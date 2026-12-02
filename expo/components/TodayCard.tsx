import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Zap, CalendarClock, Clock3, ChevronRight } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { Fonts } from '@/constants/theme';
import { useThemedStyles } from '@/providers/ThemeProvider';
import { useDayKey, useMinuteClock } from '@/lib/useNow';
import { THEME_STYLE, PLANET_THEME, THEME_LABEL_BY_PLANET } from '@/constants/placeThemes';
import { THEMES, type BirthMoment, type Theme } from '@/services/places';
import { travelCalendar, describeWindow, formatWindow } from '@/services/places-timing';
import { alignmentMoments, daysLeft, daysUntil, inDays, inTime, clockTime } from '@/services/today';
import { compassWords } from '@/services/compass';
import type { City } from '@/data/cities';

const PLANETS = THEMES.map((t) => t.planet);
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * What is different today, at the top of Places: which life areas are active and for
 * how many more days, what starts next, and the next "moment" — the minute a planet is
 * back in the direction it was in at birth, seen from home. Everything here changes
 * from one day to the next, and the countdown from one minute to the next.
 */
export default function TodayCard({
  birth,
  home,
  onShowArea,
  onShowCompass,
}: {
  birth: BirthMoment;
  home: City | null;
  onShowArea: (theme: Theme) => void;
  onShowCompass: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const dayKey = useDayKey();
  const now = useMinuteClock();

  const { live, next } = useMemo(() => {
    const entries = travelCalendar(birth, PLANETS, new Date(), 365, 40);
    const active = entries.filter((e) => e.live).slice(0, 3);
    const upcoming = entries.filter((e) => !e.live);
    // "Next" is more useful for an area that isn't already active today.
    return { live: active, next: upcoming.find((e) => !active.some((a) => a.natal === e.natal)) ?? upcoming[0] ?? null };
    // dayKey is deliberately a dependency: the windows move with today's date.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birth, dayKey]);

  // Two days of moments, computed once a day; the next one is picked against the
  // ticking clock so it rolls over on its own as each passes.
  const moments = useMemo(
    () => (home ? alignmentMoments(birth, home, new Date(), 48) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [birth, home, dayKey],
  );
  const moment = moments.find((m) => m.at.getTime() > now.getTime() - 60000) ?? null;

  const date = `${WEEKDAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}`;

  return (
    <LinearGradient
      colors={[Colors.deepViolet, Colors.heroMid, Colors.bgCardSolid]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>TODAY</Text>
        <Text style={styles.date}>{date}</Text>
      </View>

      {live.length === 0 && (
        <Text style={styles.quiet}>A quiet day on your map: nothing is at its peak right now.</Text>
      )}

      {live.map((entry) => {
        const theme = PLANET_THEME[entry.natal];
        const { color } = THEME_STYLE[theme];
        const area = THEME_LABEL_BY_PLANET[entry.natal];
        return (
          <Pressable
            key={entry.natal}
            onPress={() => onShowArea(theme)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${area} places are active, ${daysLeft(entry.window.end, now)}. ${describeWindow(entry.window, entry.natal)}. Show on map.`}
          >
            <View style={[styles.icon, { backgroundColor: `${color}26` }]}>
              <Zap size={14} color={color} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.title}>{area} places are active</Text>
              <Text style={styles.sub}>
                <Text style={styles.count}>{daysLeft(entry.window.end, now)}</Text> · {describeWindow(entry.window, entry.natal)}
              </Text>
            </View>
            <ChevronRight size={15} color={Colors.textMuted} />
          </Pressable>
        );
      })}

      {next && (
        <Pressable
          onPress={() => onShowArea(PLANET_THEME[next.natal])}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`Next: ${THEME_LABEL_BY_PLANET[next.natal]} places start ${inDays(daysUntil(next.window.start, now))}, ${formatWindow(next.window, now)}. Show on map.`}
        >
          <View style={styles.icon}>
            <CalendarClock size={14} color={Colors.purpleLight} />
          </View>
          <View style={styles.copy}>
            <Text style={styles.title}>Next: {THEME_LABEL_BY_PLANET[next.natal]} places</Text>
            <Text style={styles.sub}>
              <Text style={styles.count}>{inDays(daysUntil(next.window.start, now))}</Text> · {formatWindow(next.window, now)}
            </Text>
          </View>
          <ChevronRight size={15} color={Colors.textMuted} />
        </Pressable>
      )}

      {moment && (
        <Pressable
          onPress={onShowCompass}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`Your next moment: ${THEME_LABEL_BY_PLANET[moment.planet]} at ${clockTime(moment.at)}, ${daysUntil(moment.at, now) === 0 ? inTime(moment.at, now) : 'tomorrow'}. Open the compass.`}
        >
          <View style={styles.icon}>
            <Clock3 size={14} color={THEME_STYLE[PLANET_THEME[moment.planet]].color} />
          </View>
          <View style={styles.copy}>
            <Text style={styles.title}>
              Your {THEME_LABEL_BY_PLANET[moment.planet].toLowerCase()} moment · {clockTime(moment.at)}
            </Text>
            <Text style={styles.sub}>
              <Text style={styles.count}>{daysUntil(moment.at, now) === 0 ? inTime(moment.at, now) : 'tomorrow'}</Text> ·{' '}
              {moment.planet} is back in the {compassWords(moment.azimuth)}, where it was when you were born.
            </Text>
          </View>
          <ChevronRight size={15} color={Colors.textMuted} />
        </Pressable>
      )}
    </LinearGradient>
  );
}

const createStyles = () => StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(192,154,235,0.26)', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, marginBottom: 18 },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 },
  eyebrow: { color: Colors.accent, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  date: { color: Colors.textSecondary, fontSize: 13, fontWeight: '700' },
  quiet: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, minHeight: 44 },
  pressed: { opacity: 0.75 },
  icon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(192,154,235,0.16)' },
  copy: { flex: 1, gap: 2 },
  title: { color: Colors.textPrimary, fontSize: 15, fontFamily: Fonts.display, fontWeight: '800', lineHeight: 20 },
  count: { color: Colors.accent, fontWeight: '800' },
  sub: { color: Colors.textSecondary, fontSize: 13, lineHeight: 18 },
});
