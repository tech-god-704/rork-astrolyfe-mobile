import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RotateCcw, Sparkles } from 'lucide-react-native';
import { useAuth } from '@/providers/AuthProvider';
import AppBackground from '@/components/AppBackground';
import BrandMark from '@/components/BrandMark';
import Colors from '@/constants/colors';
import { Fonts, contentColumn } from '@/constants/theme';
import { useThemedStyles } from '@/providers/ThemeProvider';
import { SUPPORT_URL } from '@/constants/links';

/**
 * No pricing, no "buy"/"unlock" CTA, no link to any purchase flow — deliberately.
 * Apple's Guideline 3.1.1 requires In-App Purchase for subscriptions unlocked inside
 * the app; this app doesn't sell anything in-app at all today (accounts and
 * subscriptions are both created on the web funnel), so this screen only ever
 * explains account status and offers Restore/Sign out. Do not add a purchase button
 * or external checkout link here without also adding real StoreKit/IAP — a prominent
 * CTA that opens a browser to pay is exactly the pattern Apple review rejects.
 */
export default function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const styles = useThemedStyles(createStyles);
  const { isSubscribed, isLoading, profileStatus, refreshProfile, signOut } = useAuth();
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);
  const restoreMessageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [checked, setChecked] = useState(0);

  useEffect(() => {
    return () => {
      if (restoreMessageTimer.current) clearTimeout(restoreMessageTimer.current);
    };
  }, []);

  // After a manual refresh settles, say what happened: a connection problem and an
  // inactive account need different words.
  useEffect(() => {
    if (checked === 0 || profileStatus === 'loading') return;
    setRestoreMessage(
      profileStatus === 'failed'
        ? "Couldn't reach the server. Check your connection and try again."
        : "This account still isn't active.",
    );
    if (restoreMessageTimer.current) clearTimeout(restoreMessageTimer.current);
    restoreMessageTimer.current = setTimeout(() => setRestoreMessage(null), 5000);
    // Only when a refresh finishes, not on every status change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  if (isSubscribed) return <>{children}</>;

  // Still finding out: either the app is starting, or sign-in just finished and the
  // profile is on its way. Showing "not active" here flashed it at every login.
  if (isLoading || profileStatus === 'loading') {
    return (
      <View style={styles.loading}>
        <AppBackground />
        <BrandMark size={84} />
        <Text style={styles.loadingText}>Checking your access…</Text>
      </View>
    );
  }

  const restore = async () => {
    setRestoring(true);
    setRestoreMessage(null);
    try {
      await refreshProfile();
      // If this found an active account, isSubscribed flips true and the component
      // returns <>{children}</> before any message could be seen — so one only ever
      // surfaces when the button would otherwise look like it did nothing. Which one
      // is decided from profileStatus once it settles (see the effect below).
      setChecked((n) => n + 1);
    } catch {
      setRestoreMessage("Couldn't check right now. Try again in a moment.");
      restoreMessageTimer.current = setTimeout(() => setRestoreMessage(null), 5000);
    } finally {
      setRestoring(false);
    }
  };

  const offline = profileStatus === 'failed';

  return (
    <View style={styles.container}>
      <AppBackground />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.topline}>
            <Text style={styles.brand}>ASTROLYFE</Text>
            <Text style={styles.issue}>ACCOUNT STATUS</Text>
          </View>

          <View style={styles.mark}>
            <BrandMark size={112} />
          </View>

          {offline ? (
            <>
              <Text style={styles.eyebrow}>CAN&apos;T REACH THE SERVER</Text>
              <Text style={styles.title}>We couldn&apos;t load your account just now.</Text>
              <Text style={styles.subtitle}>
                This is a connection problem, not a problem with your account. Check your internet and try again.
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.eyebrow}>ACCOUNT NOT ACTIVE</Text>
              <Text style={styles.title}>This account isn&apos;t active yet.</Text>
              <Text style={styles.subtitle}>
                If you just set it up, it can take a minute to sync. Tap Refresh below, or contact support if it stays
                this way.
              </Text>
            </>
          )}

          {!offline && (
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>WHAT AN ACTIVE ACCOUNT INCLUDES</Text>
            {[
              'Your power places: the cities your chart lights up',
              'Couple Map and your soulmate portrait',
              'Your travel calendar and personal city reports',
            ].map((feature, index) => (
              <View key={feature} style={[styles.feature, index > 0 && styles.featureBorder]}>
                <View style={styles.check}>
                  <Sparkles size={12} color="#FFFFFF" strokeWidth={2.4} />
                </View>
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>
          )}

          <Pressable
            style={({ pressed }) => [styles.restoreBtn, pressed && !restoring && styles.pressed]}
            onPress={restore}
            disabled={restoring}
            accessibilityRole="button"
            accessibilityLabel={offline ? 'Try again' : 'Refresh my account'}
            accessibilityState={{ disabled: restoring, busy: restoring }}
          >
            {restoring ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <RotateCcw size={16} color="#FFFFFF" />
            )}
            <Text style={styles.restoreBtnText}>{offline ? 'Try again' : 'Refresh my account'}</Text>
          </Pressable>

          {restoreMessage && (
            <Text style={styles.restoreMessage} accessibilityLiveRegion="polite">{restoreMessage}</Text>
          )}

          <Pressable
            style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
            onPress={() => Linking.openURL(SUPPORT_URL).catch(() => {})}
            accessibilityRole="link"
            accessibilityLabel="Contact support"
          >
            <Text style={styles.signOutText}>Contact support</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
            onPress={signOut}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const createStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  safeArea: { flex: 1 },
  scroll: { ...contentColumn, flexGrow: 1, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 30 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg, gap: 18 },
  loadingText: { color: Colors.textMuted, fontSize: 13, letterSpacing: 0.5 },
  topline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: Colors.textPrimary, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  issue: { color: Colors.textMuted, fontSize: 9, fontWeight: '700', letterSpacing: 1.2 },
  mark: { alignItems: 'center', marginTop: 32, marginBottom: 28 },
  eyebrow: { color: Colors.gold, fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 12 },
  title: { color: Colors.textPrimary, fontFamily: Fonts.display, fontSize: 38, lineHeight: 43, letterSpacing: -0.8 },
  subtitle: { color: Colors.textSecondary, fontSize: 15, lineHeight: 23, marginTop: 14, marginBottom: 24 },
  preview: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.bgCardBorder, marginBottom: 22 },
  previewLabel: { color: Colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, paddingVertical: 13 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  featureBorder: { borderTopWidth: 1, borderTopColor: 'rgba(218,200,242,0.08)' },
  check: { width: 23, height: 23, borderRadius: 12, backgroundColor: Colors.gold, alignItems: 'center', justifyContent: 'center' },
  featureText: { flex: 1, color: Colors.textSecondary, fontSize: 14, lineHeight: 20 },
  restoreBtn: {
    minHeight: 56,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.purple,
  },
  restoreBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  restoreMessage: { color: Colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 10 },
  signOut: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  signOutText: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
});
