import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, RefreshControl, Modal, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Unlock, BookOpen, Sparkles, ChevronRight, X, Compass, Sun, Clock3 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { Fonts, contentColumn } from '@/constants/theme';
import { useAuth } from '@/providers/AuthProvider';
import { fetchUserReports, REPORT_META, type ReportType, type UserReport } from '@/services/reports';
import GlassCard from '@/components/GlassCard';
import { parseReport, extractImageSrc, type Inline } from '@/lib/reportFormat';
import AppBackground from '@/components/AppBackground';
import { useThemedStyles } from '@/providers/ThemeProvider';

// Every subscriber gets all of these as part of the one bundled SoulSketch purchase —
// there is no separate a-la-carte catalog today (the `products` collection has exactly
// one row, the subscription entry ticket itself). This screen used to gate these behind
// a `products` + `purchases` unlock check that could never succeed: `purchases` has zero
// rows ever (the real webhook writes straight to users/profiles), and product slugs
// ("soulmate-sketch-trial") never matched report types ("full_map", "venus_love", ...)
// even if it had. Driving the list from REPORT_META directly is what actually reflects
// what a subscriber is entitled to.
const REPORT_ORDER: ReportType[] = [
  'soulmate_portrait',
  'full_map',
  'venus_love',
  'sun_career',
  'moon_wellbeing',
  'transit_forecast',
];

export default function InsightsScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { user } = useAuth();
  const [viewingReport, setViewingReport] = useState<UserReport | null>(null);

  const reportsQuery = useQuery({
    queryKey: ['userReports', user?.email],
    queryFn: () => fetchUserReports(user!.email!),
    enabled: !!user?.email,
    staleTime: 1000 * 60 * 2,
    // One retry, not the app default of two: each attempt can wait 10 s on a hung
    // connection, and three of them kept the spinner up for over half a minute.
    retry: 1,
  });

  const reports = reportsQuery.data ?? [];
  const reportByType = new Map<ReportType, UserReport>();
  // Rows arrive newest first; keep the newest of each type.
  for (const r of reports) {
    if (!reportByType.has(r.report_type)) reportByType.set(r.report_type, r);
  }
  const availableCount = REPORT_ORDER.filter((type) => reportByType.has(type)).length;
  const collectionProgress = Math.round((availableCount / REPORT_ORDER.length) * 100);

  const onRefresh = () => {
    void reportsQuery.refetch();
  };

  return (
    <View style={styles.container}>
      <AppBackground />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={reportsQuery.isRefetching} onRefresh={onRefresh} tintColor={Colors.purple} />}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>YOUR CITY REPORTS</Text>
              <Text style={styles.title}>Insights</Text>
              <Text style={styles.subtitle}>In-depth reports on your places, from your exact birth moment.</Text>
            </View>
            <View style={styles.headerIcon}>
              <Sparkles size={24} color={Colors.gold} />
            </View>
          </View>

          <LinearGradient
            colors={[Colors.deepViolet, Colors.heroMid, Colors.bgCardSolid]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.toolkitHero}
          >
            <View style={styles.toolkitTop}>
              <View>
                <Text style={styles.toolkitEyebrow}>YOUR REPORTS</Text>
                <Text style={styles.toolkitTitle}>{availableCount} of {REPORT_ORDER.length} reports ready</Text>
              </View>
            </View>
            <Text style={styles.toolkitText}>In-depth reads on your best cities for love, career and home, and when to go.</Text>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={[Colors.nebulaMagenta, Colors.electricBlue]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${collectionProgress}%` as unknown as number }]}
              />
            </View>
            <Text style={styles.progressText}>{availableCount === REPORT_ORDER.length ? 'All of your reports are ready' : 'The rest are being prepared'}</Text>
          </LinearGradient>

          <Text style={styles.sectionLabel}>Core tools</Text>
          <View style={styles.discoveryRow}>
            <Pressable style={({ pressed }) => [styles.discoveryCard, pressed && styles.cardPressed]} onPress={() => router.push('/(app)/chart')} accessibilityRole="button" accessibilityLabel="Open your birth chart">
              <Compass size={20} color={Colors.gold} />
              <View style={styles.discoveryCopy}>
                <Text style={styles.discoveryTitle}>Birth chart</Text>
                <Text style={styles.discoveryText}>Read your placements</Text>
              </View>
              <ChevronRight size={16} color={Colors.textMuted} />
            </Pressable>
            <Pressable style={({ pressed }) => [styles.discoveryCard, pressed && styles.cardPressed]} onPress={() => router.push('/(app)/horoscope')} accessibilityRole="button" accessibilityLabel="Open your daily forecast">
              <Sun size={20} color={Colors.accent} />
              <View style={styles.discoveryCopy}>
                <Text style={styles.discoveryTitle}>Daily forecast</Text>
                <Text style={styles.discoveryText}>From your exact chart</Text>
              </View>
              <ChevronRight size={16} color={Colors.textMuted} />
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>Personal reports</Text>
          {reportsQuery.isLoading ? (
            <View style={styles.loaderWrap} accessibilityLiveRegion="polite">
              <ActivityIndicator color={Colors.purple} />
              <Text style={styles.loaderText}>Loading your reports…</Text>
            </View>
          ) : reportsQuery.isError && reports.length === 0 ? (
            <View style={styles.loaderWrap} accessibilityLiveRegion="polite">
              <Text style={styles.loaderText}>We couldn&apos;t load your reports. Check your connection.</Text>
              <Pressable
                onPress={() => reportsQuery.refetch()}
                style={({ pressed }) => [styles.viewBtn, pressed && { opacity: 0.8 }]}
                accessibilityRole="button"
                accessibilityLabel="Try loading your reports again"
              >
                <Text style={styles.viewBtnText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.productList}>
              {REPORT_ORDER.map((type) => {
                const meta = REPORT_META[type];
                const report = reportByType.get(type);
                const isReady = !!report;
                return (
                  <GlassCard
                    key={type}
                    variant={isReady ? 'glow' : 'default'}
                    glowColor={isReady ? Colors.success : undefined}
                    style={styles.productCard}
                  >
                    {/* Accent line */}
                    <View style={[styles.productAccent, { backgroundColor: isReady ? Colors.success : Colors.purple }]} />

                    <View style={styles.productHeader}>
                      <View style={[styles.productIcon, isReady ? styles.productIconUnlocked : styles.productIconLocked]}>
                        {isReady ? (
                          <Unlock size={18} color={Colors.success} />
                        ) : (
                          <Clock3 size={18} color={Colors.purpleLight} />
                        )}
                      </View>
                      <View style={styles.productInfo}>
                        <Text style={styles.productName}>{meta.title}</Text>
                      </View>
                      <View style={[styles.unlockedBadge, !isReady && styles.pendingBadge]}>
                        <Text style={[styles.unlockedText, !isReady && styles.pendingText]}>
                          {isReady ? 'Ready' : 'In progress'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.productDesc}>{meta.description}</Text>

                    {isReady ? (
                      <Pressable
                        style={({ pressed }) => [styles.viewBtn, pressed && { opacity: 0.8 }]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                          setViewingReport(report);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Read ${meta.title}`}
                      >
                        <BookOpen size={14} color={Colors.success} />
                        <Text style={styles.viewBtnText}>Read report</Text>
                        <ChevronRight size={14} color={Colors.success} />
                      </Pressable>
                    ) : (
                      <Pressable
                        style={({ pressed }) => [styles.pendingRow, pressed && { opacity: 0.7 }]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                          Alert.alert(
                            meta.title,
                            "Your report is being prepared. It will appear here, and we'll email you, the moment it's ready.",
                          );
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`${meta.title} is still being prepared`}
                      >
                        <Text style={styles.pendingRowText}>Being prepared. We&apos;ll email you when it&apos;s ready.</Text>
                      </Pressable>
                    )}
                  </GlassCard>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Report Viewer Modal */}
      <Modal visible={!!viewingReport} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setViewingReport(null)}>
        <View style={styles.modalContainer}>
          <AppBackground quiet />
          <SafeAreaView style={styles.safeArea} edges={['top']}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleWrap}>
                <Text style={styles.modalTitle}>
                  {viewingReport ? (REPORT_META[viewingReport.report_type]?.title ?? 'Report') : ''}
                </Text>
              </View>
              <Pressable style={({ pressed }) => [styles.modalClose, pressed && styles.cardPressed]} onPress={() => setViewingReport(null)} accessibilityRole="button" accessibilityLabel="Close report">
                <X size={20} color={Colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {viewingReport && (
                <GlassCard style={styles.reportCard}>
                  {viewingReport.report_type === 'soulmate_portrait' ? (
                    // The portrait row carries a single <img> tag, so the text
                    // renderer below strips it to an empty string. Pull the src out
                    // and show the image itself.
                    (() => {
                      const src = extractImageSrc(viewingReport.content_html);
                      return src ? (
                        <Image
                          source={{ uri: src }}
                          style={styles.portraitImage}
                          resizeMode="contain"
                          accessibilityLabel="Your soulmate portrait"
                        />
                      ) : (
                        <Text style={styles.reportContent}>
                          Your portrait is still being created. Check back in a moment.
                        </Text>
                      );
                    })()
                  ) : (
                    <ReportBody html={viewingReport.content_html} styles={styles} />
                  )}
                </GlassCard>
              )}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

type InsightsStyles = ReturnType<typeof createStyles>;

function renderInlines(inlines: Inline[], styles: InsightsStyles) {
  return inlines.map((part, i) => (
    <Text key={i} style={[part.bold && styles.reportBold, part.italic && styles.reportItalic]}>
      {part.text}
    </Text>
  ));
}

/**
 * Reports are stored as Markdown. Rendering them through a tag-stripper left the
 * syntax on screen, so this draws the blocks parseReport() produces instead.
 */
function ReportBody({ html, styles }: { html: string; styles: InsightsStyles }) {
  const blocks = useMemo(() => parseReport(html), [html]);

  if (blocks.length === 0) {
    return <Text style={styles.reportContent}>This report has no content yet.</Text>;
  }

  return (
    <View>
      {blocks.map((block, i) => {
        switch (block.kind) {
          case 'rule':
            return <View key={i} style={styles.reportRule} />;
          case 'heading':
            return (
              <Text key={i} style={[styles.reportHeading, block.level <= 2 && styles.reportHeadingLarge]}>
                {renderInlines(block.inlines, styles)}
              </Text>
            );
          case 'bullet':
            return (
              <View key={i} style={styles.reportBulletRow}>
                <Text style={styles.reportBulletDot}>•</Text>
                <Text style={[styles.reportContent, styles.reportBulletText]}>
                  {renderInlines(block.inlines, styles)}
                </Text>
              </View>
            );
          case 'quote':
            return (
              <Text key={i} style={[styles.reportContent, styles.reportQuote]}>
                {renderInlines(block.inlines, styles)}
              </Text>
            );
          default:
            return (
              <Text key={i} style={[styles.reportContent, styles.reportParagraph]}>
                {renderInlines(block.inlines, styles)}
              </Text>
            );
        }
      })}
    </View>
  );
}

const createStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  cardPressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  safeArea: { flex: 1 },
  scrollContent: { ...contentColumn, paddingHorizontal: 20, paddingBottom: 100 },

  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 8, marginBottom: 24, gap: 12 },
  headerCopy: { flex: 1 },
  eyebrow: { color: Colors.gold, fontSize: 9, fontWeight: '900', letterSpacing: 1.55, marginBottom: 6 },
  title: { fontSize: 36, fontFamily: Fonts.display, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -1 },
  subtitle: { fontSize: 15, color: Colors.textSecondary, marginTop: 4 },
  headerIcon: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: Colors.bgCardBorder, backgroundColor: Colors.goldDim, alignItems: 'center', justifyContent: 'center' },
  toolkitHero: { borderRadius: 24, borderWidth: 1, borderColor: 'rgba(192,154,235,0.26)', padding: 20, marginBottom: 28, overflow: 'hidden' },
  toolkitTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  toolkitEyebrow: { color: Colors.purpleLight, fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginBottom: 6 },
  toolkitTitle: { color: Colors.textPrimary, fontSize: 21, fontWeight: '800', letterSpacing: -0.35 },
  reportCount: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, backgroundColor: Colors.bgCard },
  reportCountText: { color: Colors.lavenderIce, fontSize: 10, fontWeight: '800' },
  toolkitText: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 13, maxWidth: 310 },
  progressTrack: { height: 5, borderRadius: 3, backgroundColor: Colors.mapLineStrong, overflow: 'hidden', marginTop: 18 },
  progressFill: { height: 5, borderRadius: 3 },
  progressText: { color: Colors.textMuted, fontSize: 10, fontWeight: '700', marginTop: 8 },
  sectionLabel: { color: Colors.textPrimary, fontFamily: Fonts.display, fontSize: 22, fontWeight: '800', letterSpacing: -0.45, marginBottom: 12 },
  discoveryRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  discoveryCard: { flex: 1, minHeight: 112, borderWidth: 1, borderColor: Colors.bgCardBorder, borderRadius: 18, backgroundColor: 'rgba(218,200,242,0.035)', justifyContent: 'center', gap: 10, padding: 14 },
  discoveryCopy: { flex: 1 },
  discoveryTitle: { color: Colors.textPrimary, fontSize: 13, fontWeight: '800' },
  discoveryText: { color: Colors.textMuted, fontSize: 12, marginTop: 3 },

  loaderWrap: { alignItems: 'center', gap: 12, paddingTop: 60 },
  loaderText: { fontSize: 14, color: Colors.textMuted },

  productList: { gap: 14 },
  productCard: { gap: 14, overflow: 'hidden' },
  productAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, borderRadius: 2 },
  // Wraps so that in a narrow window (iPad Slide Over, small phones) the status badge
  // drops to its own line instead of squeezing the title until a word breaks.
  productHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  productIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  productIconUnlocked: { backgroundColor: Colors.successDim },
  productIconLocked: { backgroundColor: Colors.purpleDim },
  productInfo: { flexGrow: 1, flexShrink: 1, flexBasis: 120 },
  productName: { fontSize: 18, fontFamily: Fonts.display, fontWeight: '800', color: Colors.textPrimary },
  unlockedBadge: { backgroundColor: Colors.successDim, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  unlockedText: { fontSize: 11, fontWeight: '700', color: Colors.success, textTransform: 'uppercase', letterSpacing: 0.5 },
  pendingBadge: { backgroundColor: Colors.purpleDim },
  pendingText: { color: Colors.purpleLight },
  productDesc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 21 },

  viewBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: Colors.successDim, borderRadius: 14, alignSelf: 'flex-start' },
  viewBtnText: { fontSize: 14, fontWeight: '600', color: Colors.success },
  pendingRow: { paddingVertical: 10, paddingHorizontal: 14, backgroundColor: Colors.purpleDim, borderRadius: 14, alignSelf: 'flex-start' },
  pendingRowText: { fontSize: 12.5, fontWeight: '600', color: Colors.purpleLight },

  // Report viewer modal
  modalContainer: { flex: 1, backgroundColor: Colors.bg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.bgCardBorder, gap: 12 },
  modalTitleWrap: { flex: 1 },
  modalTitle: { fontSize: 20, fontFamily: Fonts.display, fontWeight: '800', color: Colors.textPrimary },
  modalClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.bgCard, alignItems: 'center', justifyContent: 'center' },
  modalScroll: { paddingHorizontal: 20, paddingVertical: 20, paddingBottom: 40 },
  reportCard: { padding: 20 },
  portraitImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  reportContent: { fontSize: 17, fontFamily: Fonts.display, color: Colors.textSecondary, lineHeight: 29 },
  reportParagraph: { marginBottom: 10 },
  reportHeading: { fontSize: 19, fontFamily: Fonts.display, fontWeight: '700', color: Colors.textPrimary, lineHeight: 27, marginTop: 14, marginBottom: 8 },
  reportHeadingLarge: { fontSize: 22, lineHeight: 30 },
  reportBold: { fontWeight: '700', color: Colors.textPrimary },
  reportItalic: { fontStyle: 'italic' },
  reportRule: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.bgCardBorder, marginVertical: 16 },
  reportBulletRow: { flexDirection: 'row', marginBottom: 10 },
  reportBulletDot: { fontSize: 17, lineHeight: 29, color: Colors.purpleLight, width: 18 },
  reportBulletText: { flex: 1 },
  reportQuote: { borderLeftWidth: 2, borderLeftColor: Colors.purpleLight, paddingLeft: 12, fontStyle: 'italic', marginBottom: 10 },
});
