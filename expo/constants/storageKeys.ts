/** Shared AsyncStorage keys used across more than one screen/provider. */

/**
 * Set once by welcome-tour's finish(), consumed once by Home on its next mount to
 * show the one-time notification pre-permission prompt.
 */
export const NOTIF_PROMPT_FLAG = 'astrolyfe:pending_notif_prompt';

/**
 * Local fallback for "this account has seen the welcome tour," set unconditionally by
 * finish() regardless of whether the onboarding_completed write to PocketBase
 * succeeded. Without this, a failed write left nothing to stop AuthGate from
 * re-evaluating needsOnboarding against the still-stale profile and redirecting
 * straight back to /welcome-tour in the same session — not "next login" as the write
 * failure was assumed to be tolerable, but an immediate bounce loop.
 *
 * Keyed per email (not a single global key) so a second account signing into the same
 * device is not wrongly treated as having already seen the tour.
 */
export function onboardingDoneKey(email: string): string {
  return `astrolyfe:onboarding_done_local:${email}`;
}

/**
 * Synchronous, in-memory companion to onboardingDoneKey's AsyncStorage flag.
 *
 * AsyncStorage reads are async: AuthGate only re-reads the persisted flag from an
 * effect keyed on profile.email, which does not re-fire just because finish() wrote a
 * new value for the same email. That left the exact same-session bounce this was
 * meant to fix — the persisted flag only took effect on the *next* cold start, once
 * that effect ran fresh. This gives AuthGate's navigation effect something it can read
 * in the very same tick finish() sets it, no await required.
 */
const sessionOnboardingDone = new Set<string>();

export function markOnboardingDoneThisSession(email: string): void {
  sessionOnboardingDone.add(email);
}

export function isOnboardingDoneThisSession(email: string): boolean {
  return sessionOnboardingDone.has(email);
}

/**
 * The partner entered on the Couple Map, per account. Kept only on this device: it is
 * someone else's birth data, and nothing server-side needs it. Cleared by
 * deleteAccount() alongside the rest of the account's local state.
 */
export function couplePartnerKey(email: string): string {
  return `astrolyfe:couple_partner:${email}`;
}

/**
 * The city the person says they live in now, for the From Home compass, per account.
 * Kept only on this device. Cleared by deleteAccount() with the rest of the account's
 * local state.
 */
export function homeCityKey(email: string): string {
  return `astrolyfe:home_city:${email}`;
}

/**
 * The last profile this device loaded for an account, so the app still opens (and the
 * on-device features still work) when the server can't be reached. Cleared on sign-out
 * and account deletion.
 */
export function profileCacheKey(email: string): string {
  return `astrolyfe:profile_cache:${email}`;
}

/** Cities the person has starred on Places, per account. On this device only. */
export function savedPlacesKey(email: string): string {
  return `astrolyfe:saved_places:${email}`;
}

/** Set once the person dismisses the "How AstroLyfe works" card on Places. */
export function placesIntroSeenKey(email: string): string {
  return `astrolyfe:places_intro_seen:${email}`;
}

/**
 * Every per-account key this device stores. Account deletion clears exactly this
 * list, so a new per-account key only needs adding here to be wiped on both deletion
 * paths.
 */
export function accountLocalKeys(email: string): string[] {
  return [
    onboardingDoneKey(email),
    couplePartnerKey(email),
    homeCityKey(email),
    placesIntroSeenKey(email),
    profileCacheKey(email),
    savedPlacesKey(email),
  ];
}
