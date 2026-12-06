import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Types come from the backend client rather than supabase-js: the app now talks to
// PocketBase through a compatible shim, and supabase-js is no longer the source of
// truth for what a session or a user is.
import type { PbSession as Session, PbUser as User } from '@/lib/supabase';
import createContextHook from '@nkzw/create-context-hook';
import { useQueryClient } from '@tanstack/react-query';
import { subscribeRealtime } from '@/lib/realtime';
import { supabase, getFileUrl } from '@/lib/supabase';
import { verifySubscriptionLive, deleteAccountServer } from '@/lib/backend';
import { normalizeBirthDate } from '@/lib/validation';
import { syncDailyReminder, cancelDailyReminder } from '@/services/notifications';
import { accountLocalKeys, profileCacheKey } from '@/constants/storageKeys';
import { sunSignFromBirth } from '@/services/places-birth';
import { clearForecastCache } from '@/services/horoscope-cache';
import type { City } from '@/data/cities';

export interface QuizData {
  birth_year?: number;
  birth_month?: number;
  birth_day?: number;
  birth_hour?: number;
  birth_minute?: number;
  birth_place?: string;
  country_code?: string;
  /** Written by the web funnel as MM/DD/YYYY — normalize before use. */
  birth_date?: string;
  [key: string]: unknown;
}

export interface UserProfile {
  /**
   * PocketBase record id on the profiles collection. Null on the users-table fallback
   * path (no profiles row exists yet) — an avatar upload needs a record to attach the
   * file to, so callers must treat a null id as "no photo upload available yet."
   */
  id: string | null;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  zodiac_sign: string | null;
  birth_date: string | null;
  birth_city: string | null;
  birth_lat: number | null;
  birth_lon: number | null;
  /**
   * IANA zone of the birthplace. Required to convert a birth-time wall clock reading
   * into UT; without it the horoscope engine cannot trust the ascendant and drops to
   * its birth-date tier.
   */
  timezone: string | null;
  quiz_data: QuizData | null;
  /**
   * True once this account has seen the post-login welcome tour. The column already
   * existed on the profiles collection with nothing reading or writing it, so every
   * first login silently skipped straight to the tab bar with no introduction.
   */
  onboarding_completed: boolean;
  notifications_enabled: boolean;
  notification_hour: number;
  notification_minute: number;
  // Subscription fields (synced by Stripe webhook → profiles table)
  subscription_status: string | null;
  subscription_product: string | null;
  subscription_period_end: string | null;
  trial_end_date: string | null;
  is_admin: boolean;
}

const ACTIVE_STATUSES = ['active', 'trialing', 'trial', 'lifetime'];

/**
 * Anything Stripe may still bill against — a superset of ACTIVE_STATUSES.
 *
 * past_due deliberately grants no access (so it is absent from ACTIVE_STATUSES and the
 * customer still sees the paywall) but DOES still have a live subscription Stripe is
 * retrying, so deleting the account under it would strand a billing relationship with
 * nothing left to cancel it against.
 */
const BILLING_ACTIVE_STATUSES = [...ACTIVE_STATUSES, 'past_due'];

/**
 * Whether this profile still has a subscription Stripe can bill against. Exported so
 * the delete-account confirmation can say out loud that continuing also cancels it —
 * required disclosure, since deleteAccount() now cancels rather than refusing.
 */
export function hasBillableSubscription(status: string | null | undefined): boolean {
  return !!status && BILLING_ACTIVE_STATUSES.includes(status);
}

/** How long a cached profile may stand in for an unreachable server. */
const PROFILE_CACHE_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

function checkIsAdmin(profile: UserProfile | null): boolean {
  // profiles.is_admin is the real mechanism, and the backend pins that field against
  // anything but a superuser write, so a user cannot grant it to themselves.
  return profile?.is_admin === true;
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isReady, setIsReady] = useState<boolean>(false);
  // Why there is (or isn't) a profile yet. Without this, "the server didn't answer" and
  // "this account has no subscription" looked identical, and a paying customer on a
  // bad connection was shown the no-subscription screen.
  const [profileStatus, setProfileStatus] = useState<'idle' | 'loading' | 'ready' | 'missing' | 'failed'>('idle');

  const fetchVersion = useRef(0);
  // The signed-in email, readable from callbacks that must not re-create on every
  // auth change (signOut).
  const emailRef = useRef<string | null>(null);
  // The account whose profile is in state, for comparisons that must not wait for a
  // render.
  const profileEmailRef = useRef<string | null>(null);
  profileEmailRef.current = profile?.email ?? null;
  const isMounted = useRef(true);
  const lastLiveEntitlementCheck = useRef(0);

  /**
   * Ask the funnel's server to check Stripe DIRECTLY (not just the webhook-synced
   * PocketBase row) and reconcile any difference. This is the safety net for missed
   * or delayed webhook deliveries: a customer whose card renewed but whose row still
   * says otherwise gets access restored without involving support. Throttled to one
   * live check per 15 minutes; the SubscriptionGuard restore button forces one.
   */
  const verifyEntitlement = useCallback(async (email: string, force = false) => {
    const now = Date.now();
    if (!force && now - lastLiveEntitlementCheck.current < 15 * 60 * 1000) return;
    lastLiveEntitlementCheck.current = now;
    try {
      const live = await verifySubscriptionLive(email);
      if (!live?.success) return;
      const stripeStatus = live.has_subscription ? live.status : 'free';
      setProfile((prev) =>
        prev && prev.subscription_status !== stripeStatus
          ? { ...prev, subscription_status: stripeStatus }
          : prev
      );
      // Write through so every surface reading the row (guard, other devices)
      // converges too. Best-effort: if this fails the state update above still
      // unblocks this session, and the next webhook event heals the row.
      void supabase
        .from('profiles')
        .update({ subscription_status: stripeStatus })
        .eq('email', email)
        .then(() => undefined, () => undefined);
    } catch {
      // Offline or server unreachable — the PocketBase-synced status stands.
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const isAdmin = useMemo(() => checkIsAdmin(profile), [profile]);

  // Keep the OS-scheduled reminder in sync with the stored preference. Runs whenever
  // the resolved profile changes — covers a fresh install, a preference changed on
  // another device, and a normal toggle from the Profile screen alike, in one place
  // rather than re-implemented at every call site that can change the setting.
  useEffect(() => {
    if (!profile) return;
    void syncDailyReminder(profile.notifications_enabled, profile.notification_hour, profile.notification_minute);
  }, [profile?.notifications_enabled, profile?.notification_hour, profile?.notification_minute]);

  /**
   * Fetch profile from PROFILES table (source of truth for mobile app).
   * Falls back to USERS table if profiles row doesn't exist yet
   * (e.g., user signed up on web but hasn't created auth account yet).
   */
  const fetchProfile = useCallback(async (email: string): Promise<UserProfile | null> => {
    const version = ++fetchVersion.current;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    // 'loading' is only for the first fetch after sign-in. A refresh of something already
    // on screen — the profile, or the "can't reach the server" / "not active" screens
    // with their Try again and Sign out buttons — must not swap it for a spinner.
    setProfileStatus((prev) => (prev === 'idle' ? 'loading' : prev));
    // Set when the server could not be reached or answered with an error, as opposed
    // to answering "no such row".
    let failed = false;
    const settle = async (result: UserProfile | null): Promise<UserProfile | null> => {
      if (version !== fetchVersion.current) return null;
      if (result) {
        setProfileStatus('ready');
        void AsyncStorage.setItem(profileCacheKey(email), JSON.stringify({ savedAt: Date.now(), profile: result })).catch(() => {});
        return result;
      }
      if (!failed) {
        // The server answered and there is no row for this account. Say so even if a
        // profile was on screen: keeping it would keep its access after the account
        // was removed elsewhere.
        setProfileStatus('missing');
        if (isMounted.current) setProfile((prev) => (prev && prev.email === email ? null : prev));
        return null;
      }
      // Unreachable server: fall back to the last profile this device saw for this
      // account, so the map, compass and dates (all worked out on the phone) keep
      // working offline. Nothing cached means a clear "can't reach the server" state.
      try {
        const raw = await AsyncStorage.getItem(profileCacheKey(email));
        const entry = raw ? (JSON.parse(raw) as { savedAt?: number; profile?: UserProfile }) : null;
        // Good for two weeks without the server: long enough for a trip with no signal,
        // short enough that a lapsed account isn't kept open indefinitely offline.
        const fresh = !!entry?.savedAt && Date.now() - entry.savedAt < PROFILE_CACHE_MAX_AGE_MS;
        const cached = fresh ? entry?.profile ?? null : null;
        // Only for the account still signed in: a sign-out or account switch while this
        // was reading must not put the previous person's profile on screen.
        if (version !== fetchVersion.current || emailRef.current !== email) return null;
        if (cached && cached.email === email) {
          setProfileStatus('ready');
          return cached;
        }
      } catch {
        // Unreadable cache — treat as none.
      }
      setProfileStatus((prev) => (prev === 'ready' ? prev : 'failed'));
      return null;
    };
    try {
      // Try profiles table first (keyed by auth.users.id, has subscription data)
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, display_name, avatar, zodiac_sign, date_of_birth, birth_city, birth_lat, birth_lon, timezone, quiz_data, onboarding_completed, notifications_enabled, notification_hour, notification_minute, subscription_status, subscription_product, subscription_period_end, trial_end_date, is_admin')
        .eq('email', email)
        .abortSignal(controller.signal)
        .maybeSingle();

      if (version !== fetchVersion.current) return null;
      if (profileError) {
        failed = true;
        return await settle(null);
      }

      if (profileData) {
        return await settle({
          id: profileData.id,
          email: profileData.email,
          display_name: profileData.display_name,
          avatar_url: profileData.avatar
            ? getFileUrl('profiles', profileData.id, profileData.avatar)
            : null,
          zodiac_sign: profileData.zodiac_sign,
          // PocketBase returns date fields as full datetimes ("1990-07-15 00:00:00.000Z"),
          // but every consumer treats birth_date as YYYY-MM-DD. Passed through raw, the
          // Profile screen showed the datetime in its birth-date field and its save
          // validation rejected it, so the customer could not save ANY profile change —
          // not even a name — without first retyping a date they never touched.
          // personal-horoscope.ts already slices the same way on its side.
          birth_date: profileData.date_of_birth ? String(profileData.date_of_birth).slice(0, 10) : null,
          birth_city: profileData.birth_city,
          timezone: profileData.timezone ?? null,
          birth_lat: profileData.birth_lat,
          birth_lon: profileData.birth_lon,
          quiz_data: profileData.quiz_data,
          onboarding_completed: profileData.onboarding_completed === true,
          notifications_enabled: profileData.notifications_enabled === true,
          notification_hour: typeof profileData.notification_hour === 'number' ? profileData.notification_hour : 8,
          notification_minute: typeof profileData.notification_minute === 'number' ? profileData.notification_minute : 0,
          subscription_status: profileData.subscription_status,
          subscription_product: profileData.subscription_product,
          subscription_period_end: profileData.subscription_period_end,
          trial_end_date: profileData.trial_end_date,
          is_admin: profileData.is_admin ?? false,
        });
      }

      // Fallback: the web quiz funnel writes public.users before auth signup, so a
      // customer who came through the funnel may have no profiles row yet.
      //
      // Only select columns that actually exist on public.users. display_name,
      // zodiac_sign, birth_city, birth_lat and birth_lon live on profiles only —
      // asking users for them fails the whole request with Postgres 42703.
      console.log('[Auth] No profiles row, falling back to users table');
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('email, birth_date, quiz_data, subscription_status')
        .eq('email', email)
        .abortSignal(controller.signal)
        .maybeSingle();

      if (version !== fetchVersion.current) return null;
      if (userError) failed = true;
      if (userError || !userData) return await settle(null);

      const quiz = userData.quiz_data as QuizData | null;

      return await settle({
        id: null,
        email: userData.email,
        display_name: null,
        avatar_url: null,
        zodiac_sign: null,
        // The users table has no timezone column; this fallback path is for funnel leads
        // who have no profile row yet, so the horoscope stays on its birth-date tier.
        timezone: null,
        // No profiles row exists yet, so the tour has definitionally never been shown.
        onboarding_completed: false,
        // No profiles row yet, so no preference has ever been set.
        notifications_enabled: false,
        notification_hour: 8,
        notification_minute: 0,
        // The funnel stores the real birth date inside quiz_data as MM/DD/YYYY.
        birth_date: normalizeBirthDate(userData.birth_date) ?? normalizeBirthDate(quiz?.birth_date),
        birth_city: null,
        birth_lat: null,
        birth_lon: null,
        quiz_data: quiz,
        subscription_status: userData.subscription_status ?? 'free',
        subscription_product: null,
        subscription_period_end: null,
        trial_end_date: null,
        is_admin: false,
      });
    } catch (e) {
      console.log('[Auth] Profile fetch exception:', e);
      failed = true;
      return await settle(null);
    } finally {
      clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Session check timed out')), 8000)
        );
        const { data: { session: existing } } = await Promise.race([sessionPromise, timeoutPromise]);
        if (!isMounted.current) return;
        setSession(existing);
        setUser(existing?.user ?? null);
        emailRef.current = existing?.user?.email ?? null;
        // AppState only calls its listener after a transition; begin refresh on the
        // initial foregrounded launch as well.
        supabase.auth.startAutoRefresh();
        if (existing?.user?.email) {
          const p = await fetchProfile(existing.user.email);
          if (isMounted.current && p) setProfile(p);
          void verifyEntitlement(existing.user.email);
        }
      } catch (e) {
        console.log('[Auth] Init error:', e);
      } finally {
        if (isMounted.current) {
          setIsLoading(false);
          setIsReady(true);
        }
      }
    };
    void init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!isMounted.current) return;
      const previousEmail = emailRef.current;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      // Set here, not at render: the offline fallback in fetchProfile reads it and can
      // run before React has rendered the new user.
      emailRef.current = newSession?.user?.email ?? null;
      if (newSession?.user?.email) {
        // A different account than the profile on screen: drop it before loading, so
        // the new person never sees (or inherits access from) the previous one.
        if (profileEmailRef.current && profileEmailRef.current !== newSession.user.email) {
          profileEmailRef.current = null;
          setProfile(null);
          setProfileStatus('idle');
        }
        // A null here is a failed, superseded or not-found fetch. None of those is a
        // reason to throw away a profile already on screen (this fires on every token
        // refresh, i.e. every time the app comes to the foreground).
        const p = await fetchProfile(newSession.user.email);
        if (isMounted.current && p) setProfile(p);
      } else {
        // Signed out (including a forced sign-out after a rejected token): cancel any
        // profile fetch still in flight so it can't repopulate state afterwards.
        fetchVersion.current += 1;
        setProfile(null);
        setProfileStatus('idle');
        // Their cached profile goes too; signOut() does the same for a manual sign-out.
        if (previousEmail) void AsyncStorage.removeItem(profileCacheKey(previousEmail)).catch(() => {});
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile, verifyEntitlement]);

  useEffect(() => {
    const handleAppState = (state: AppStateStatus) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();
        if (user?.email) {
          void fetchProfile(user.email).then((p) => {
            if (isMounted.current && p) setProfile(p);
          });
          void verifyEntitlement(user.email);
        }
      } else {
        supabase.auth.stopAutoRefresh();
      }
    };
    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [user, fetchProfile]);

  // Live updates while the app is open: a purchase, renewal, cancellation or failed
  // payment (written by the Stripe webhook) and newly delivered reports or portrait
  // show up within seconds. Closed in the background; the foreground refresh above
  // still covers anything that changed while the app was closed.
  const queryClient = useQueryClient();
  useEffect(() => {
    const email = user?.email;
    if (!user?.id || !email) return;
    let stop: (() => void) | null = null;
    let profileTimer: ReturnType<typeof setTimeout> | null = null;
    const start = () => {
      if (stop) return;
      stop = subscribeRealtime(['profiles/*', 'user_reports/*'], (e) => {
        if (e.topic.startsWith('profiles')) {
          // Webhooks often write several fields in a row: refetch once they settle.
          if (profileTimer) clearTimeout(profileTimer);
          profileTimer = setTimeout(() => {
            void fetchProfile(email).then((p) => {
              if (isMounted.current && p) setProfile(p);
            });
          }, 800);
        } else if (e.topic.startsWith('user_reports')) {
          void queryClient.invalidateQueries({ queryKey: ['userReports'] });
        }
      });
    };
    const end = () => {
      stop?.();
      stop = null;
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (state) => (state === 'active' ? start() : end()));
    return () => {
      sub.remove();
      end();
      if (profileTimer) clearTimeout(profileTimer);
    };
  }, [user?.id, user?.email, fetchProfile, queryClient]);

  const signUp = useCallback(async (
    email: string,
    password: string,
    displayName: string,
    zodiacSign: string,
    birthDate: string,
    birthCity = '',
    // Optional so existing callers keep working. With a picked city the profile gets
    // the coordinates and birth time zone every chart needs, not just a place name.
    extra?: { birthHour?: number; birthMinute?: number; city?: City | null },
  ) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName, full_name: displayName },
      },
    });
    if (error) throw error;

    // A PocketBase hook (pb_hooks/astrolyfe.pb.js, onRecordAfterCreateSuccess on
    // 'users') DOES auto-create a profiles row the instant the users record above is
    // created — confirmed by direct empirical test, not assumption. But it reads the
    // display name from users.name, which the PocketBase client shim's signUp() never
    // sets (it drops the options.data passed above entirely — see lib/pocketbase.ts).
    // So for a native in-app signup specifically, the hook's row exists but with an
    // empty display_name/zodiac_sign/birth data. upsert() finds that existing row (by
    // email) and patches it with what the customer actually entered; update() used to
    // do the same patch but could silently no-op if the hook's write raced with this
    // one, which upsert's insert-or-patch semantics don't depend on.

    const hasTime = extra?.birthHour != null && extra?.birthMinute != null;
    const city = extra?.city ?? null;
    const birthFields = {
      date_of_birth: birthDate || null,
      timezone: city?.tz ?? null,
      quiz_data: hasTime ? { birth_hour: extra!.birthHour, birth_minute: extra!.birthMinute } : null,
    };
    // Worked out from the birth details when not given, so nobody has to pick one.
    const sign = zodiacSign || (birthDate ? sunSignFromBirth({ birth_date: birthDate, ...birthFields }) : null);

    // Merge into whatever quiz answers the row already has (a funnel lead, or a hook
    // that copies them) rather than replacing them with just the birth time.
    let existingQuiz: Record<string, unknown> = {};
    if (hasTime) {
      const { data: existing } = await supabase.from('profiles').select('quiz_data').eq('email', email).maybeSingle();
      const q = (existing as { quiz_data?: unknown } | null)?.quiz_data;
      if (q && typeof q === 'object') existingQuiz = q as Record<string, unknown>;
    }

    const { data: profileRow, error: upsertError } = await supabase.from('profiles').upsert({
      email,
      user_id: data.user?.id,
      display_name: displayName,
      zodiac_sign: sign || null,
      date_of_birth: birthFields.date_of_birth,
      birth_city: birthCity || null,
      ...(city ? { birth_lat: city.lat, birth_lon: city.lon, timezone: city.tz } : {}),
      ...(hasTime ? { quiz_data: { ...existingQuiz, ...(birthCity ? { birth_place: birthCity } : {}), birth_hour: extra!.birthHour, birth_minute: extra!.birthMinute } } : {}),
    }, { onConflict: 'email' });

    if (upsertError) {
      // Deliberately does NOT throw. By this point auth.signUp() has already created
      // the account and fired SIGNED_IN, so the session is live and AuthGate will
      // navigate into the app regardless of what this function reports — throwing
      // only flashes an error the customer can't act on, since retrying calls
      // signUp() again with an email that now exists and fails with "already in use."
      // The failure is recoverable by design instead: the PocketBase hook has already
      // created the profiles row, welcome-tour asks for a name whenever display_name
      // is empty, and the Profile tab can set the rest.
      console.error('[Auth] Profile upsert failed:', upsertError.message);
    } else {
      void profileRow;
      // The SIGNED_IN event supabase.auth.signUp() fires internally already populated
      // `profile` in context from whatever the bare row looked like before this write —
      // stale display_name/etc. Refresh it now so callers (e.g. welcome-tour's
      // showProfileStep check) see what was just saved instead of asking again.
      const fresh = await fetchProfile(email);
      if (isMounted.current && fresh) setProfile(fresh);
    }

    return data;
  }, [fetchProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }, []);

  const signOut = useCallback(async () => {
    const email = emailRef.current;
    // First, before any await: a profile fetch landing during the steps below would
    // otherwise re-save the cache this is about to remove.
    fetchVersion.current += 1;
    await supabase.auth.signOut();
    // The cached profile and forecasts belong to the account that just left this
    // device; the next person to sign in here must not inherit them.
    if (email) await AsyncStorage.removeItem(profileCacheKey(email)).catch(() => {});
    await clearForecastCache().catch(() => {});
    if (isMounted.current) {
      setSession(null);
      setUser(null);
      setProfile(null);
      setProfileStatus('idle');
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    if (user?.email) {
      // "Restore my access" (SubscriptionGuard) lands here — bypass the throttle so
      // a just-renewed subscription shows up on the very first tap.
      void verifyEntitlement(user.email, true);
      const p = await fetchProfile(user.email);
      if (isMounted.current && p) setProfile(p);
      return p;
    }
    return null;
  }, [user, fetchProfile, verifyEntitlement]);

  /**
   * Required for App Store review (Guideline 5.1.1(v)): any app that supports signing
   * into an account must let the customer delete it from within the app, not just by
   * emailing support.
   *
   * On the client-side fallback path, every collection keyed by a plain user_email
   * text column is deleted explicitly before the users record, because the cascade
   * reaches none of them — checked against the live PocketBase schema rather than
   * assumed. user_reports, astro_reports and purchases have an OPTIONAL user_id
   * relation (purchases' is cascadeDelete:false); readings, compatibility_tests and
   * course_progress have no relation to users at all. The list is EMAIL_KEYED below.
   *
   * profiles/chat_conversations/chat_messages/push_tokens/notification_log are NOT
   * deleted explicitly: each reaches users through a cascadeDelete:true relation, and
   * for the first four that relation is also REQUIRED, so it can never be unset
   * (profiles.user_id is enforced at creation by a PocketBase hook as well — see
   * pb_hooks/astrolyfe.pb.js). Deleting the users record was directly tested to
   * remove all five correctly on its own. notification_log.user is the one optional
   * relation of the group, so a row written without it escapes the cascade; it holds
   * no email and no user-authored content, has no user_email column to match on, and
   * its deleteRule is admin-only, so the app cannot reach it either way — cleaning
   * those up belongs to the server endpoint, not here.
   *
   * An active subscription does NOT block deletion. It used to, on the reasoning that
   * deleting out from under a live subscription would leave it billing with no account
   * left to cancel it against — a real hazard, but the wrong remedy: 5.1.1(v) requires
   * deletion to be completable from inside the app, and "email support to cancel first"
   * is exactly the out-of-app detour the guideline exists to forbid. The server's
   * delete-account endpoint already takes cancel_subscription, so the hazard is handled
   * where it actually can be — the subscription is cancelled as part of the deletion.
   *
   * The consequence used to be that with billing live the SERVER path was mandatory,
   * and an unreachable server refused the deletion with a retryable message. That put
   * the guideline back where it started: the demo account App Review is given has to
   * carry a live subscription to get past SubscriptionGuard at all, so a reviewer who
   * hits a bad minute on the endpoint is told their account was not deleted. The
   * fallback now completes the deletion and records the uncancelled subscription in
   * deletion_requests instead, and the caller is told so it can say as much. Returns
   * { subscriptionNeedsManualCancel } for that reason.
   */
  const deleteAccount = useCallback(async () => {
    if (!user?.id || !user?.email) {
      throw new Error('No active session to delete.');
    }
    const { id, email } = user;

    // Check billing state with a direct query rather than refreshProfile(). That path
    // collapses "the request failed" and "no such row" into the same null, and its
    // version guard returns null whenever a concurrent fetch supersedes it — the
    // AppState foreground listener, pull-to-refresh, and SubscriptionGuard's restore
    // all trigger one. Routing deletion through it would refuse a customer who simply
    // has no profiles row, or who happened to background the app mid-tap, and tell
    // them to "try again when you are online" while they already are. Since account
    // deletion is an App Store requirement, wrongly blocking it is its own defect.
    // maybeSingle() separates the two cases: a real error fails closed, while an
    // absent row genuinely means nothing is being billed.
    const { data: billingRow, error: billingError } = await supabase
      .from('profiles')
      .select('subscription_status, stripe_customer_id, subscription_id')
      .eq('email', email)
      .maybeSingle();
    if (billingError) {
      throw new Error('We could not verify your subscription status. Please check your connection and try again.');
    }
    const billing = billingRow as {
      subscription_status?: string | null;
      stripe_customer_id?: string | null;
      subscription_id?: string | null;
    } | null;
    const billingStatus = billing?.subscription_status ?? '';
    const hasLiveBilling = BILLING_ACTIVE_STATUSES.includes(billingStatus);

    // Cancelling the scheduled reminder is deliberately NOT done up front. A delete
    // below can still throw, leaving the account intact, and a customer told to try
    // again should not have quietly lost their daily reminder in the attempt. Each
    // path that actually deletes cancels it itself. Best-effort throughout: not worth
    // failing a deletion over a local notification that stops mattering the moment the
    // session is gone anyway.

    // Server-first: the PHP endpoint also removes the Brevo contact and portrait
    // files (neither of which is reachable from the app), cancels Stripe when asked,
    // and deletes the PocketBase auth record cleanly. If it succeeds there is nothing
    // left to do client-side. On failure fall through to the client-side cleanup
    // below, which deletes either way and records any subscription it could not cancel.
    try {
      const res = await deleteAccountServer(hasLiveBilling);
      if (res?.success) {
        await cancelDailyReminder().catch(() => {});
        await AsyncStorage.multiRemove(accountLocalKeys(email)).catch(() => {});
        await signOut();
        return { subscriptionNeedsManualCancel: false };
      }
    } catch {
      // Offline / server error — fall through to the client-side path below.
    }

    // Reaching here means the server endpoint — the only thing that can cancel Stripe —
    // did not complete. This used to refuse the deletion outright so a subscription
    // could never be left billing with no account to identify it.
    //
    // That refusal is the wrong trade for the situation Apple actually tests. The whole
    // app sits behind SubscriptionGuard, so the demo account App Review is given must
    // carry a live subscription, which means a reviewer tapping Delete Account lands on
    // exactly this branch the moment the endpoint is unreachable — and 5.1.1(v) does not
    // accept "we could not delete your account, try again" as the outcome. Apple does not
    // require the app to cancel a subscription bought outside it; it requires the account
    // to go. So delete, and leave a durable trail for the subscription.
    //
    // deletion_requests is written before anything is removed, while the auth token and
    // the Stripe ids still exist (its createRule pins email to the caller's own, and it
    // is admin-read-only so it exposes nothing back to clients). Best-effort by design:
    // failing to write an audit row must not resurrect the refusal this replaces, and a
    // Stripe subscription is searchable by customer email regardless, so support can
    // still find it if this row never lands.
    let subscriptionNeedsManualCancel = false;
    if (hasLiveBilling) {
      subscriptionNeedsManualCancel = true;
      await supabase
        .from('deletion_requests')
        .insert({
          email,
          stripe_customer_id: billing?.stripe_customer_id ?? '',
          subscription_id: billing?.subscription_id ?? '',
          subscription_status: billingStatus,
          reason: 'account deleted client-side; server endpoint unreachable so Stripe was not cancelled',
          resolved: false,
        })
        .then(() => undefined, () => undefined);
    }

    // Every collection keyed by a plain user_email text column, which is to say every
    // one the cascade does not reach when the users record goes. Verified against the
    // live schema: readings, compatibility_tests and course_progress have no relation
    // to users at all, and were surviving this path still holding the customer's email,
    // their generated reading content and their compatibility partner names. The other
    // three have an optional user_id relation (purchases' is cascadeDelete:false).
    // profiles, chat_conversations, chat_messages, push_tokens and notification_log all
    // reach users through a cascadeDelete relation and are left to it.
    //
    // A collection added to the backend later needs adding here too, or the customer's
    // data outlives their account on this fallback path.
    const EMAIL_KEYED = [
      'user_reports',
      'astro_reports',
      'purchases',
      'readings',
      'compatibility_tests',
      'course_progress',
    ] as const;

    for (const collection of EMAIL_KEYED) {
      const { error } = await supabase.from(collection).delete().eq('user_email', email);
      if (error) throw new Error(error.message);
    }

    const { error: userError } = await supabase.from('users').delete().eq('id', id);
    if (userError) throw new Error(userError.message);

    // Only now, past the last step that can throw. Cancelling before the deletes
    // would leave a customer who is told to retry (a delete above failed, so the
    // account still exists) silently without their daily reminder — nothing
    // re-schedules it, since the sync effect only fires when the stored preference
    // itself changes.
    await cancelDailyReminder().catch(() => {});

    // Every per-account key on this device: the partner and home city are personal
    // data, and the onboarding flag would otherwise make this email, signing up again
    // later, read as having already finished onboarding.
    await AsyncStorage.multiRemove(accountLocalKeys(email)).catch(() => {});

    // Delegates to signOut() rather than duplicating its session-clearing steps, so a
    // future change there (e.g. clearing a query cache) doesn't need to be kept in
    // sync by hand in two places.
    await signOut();

    return { subscriptionNeedsManualCancel };
  }, [user, signOut]);

  const isSubscribed = useMemo(() => {
    // Admins get the paid surfaces without a subscription row. is_admin comes from
    // profiles and is pinned by the backend against anything but a superuser write
    // (see checkIsAdmin), so this is not self-grantable.
    if (isAdmin) return true;
    const status = profile?.subscription_status;
    return status ? ACTIVE_STATUSES.includes(status) : false;
  }, [profile, isAdmin]);

  return useMemo(() => ({
    session,
    user,
    profile,
    isLoading,
    isReady,
    profileStatus,
    isAuthenticated: !!session,
    isAdmin,
    isSubscribed,
    signUp,
    signIn,
    signOut,
    deleteAccount,
    refreshProfile,
  }), [session, user, profile, isLoading, isReady, profileStatus, isAdmin, isSubscribed, signUp, signIn, signOut, deleteAccount, refreshProfile]);
});
