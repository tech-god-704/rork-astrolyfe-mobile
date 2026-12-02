import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Star, ChevronRight } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { Fonts } from '@/constants/theme';
import GlassCard from '@/components/GlassCard';
import { useThemedStyles } from '@/providers/ThemeProvider';
import { useDayKey } from '@/lib/useNow';
import { THEME_STYLE, PLANET_THEME, THEME_LABEL_BY_PLANET } from '@/constants/placeThemes';
import type { BirthMoment } from '@/services/places';
import { formatWindow } from '@/services/places-timing';
import { cityStatus, daysLeft, daysUntil, inDays } from '@/services/today';
import type { City } from '@/data/cities';

/**
 * The cities the person has starred, soonest-active first, each with a countdown to
 * when it is next active for them. Tapping one opens it in "Check a city".
 */
function SavedPlaces({ birth, saved, onOpen, onRemove }: { birth: BirthMoment; saved: City[]; onOpen: (city: City) => void; onRemove: (city: City) => void }) {
  const styles = useThemedStyles(createStyles);
  const dayKey = useDayKey();

  const rows = useMemo(() => {
    const now = new Date();
    return saved
      .map((city) => ({ city, status: cityStatus(birth, city, now) }))
      .sort((a, b) => a.status.sortKey - b.status.sortKey);
    // dayKey is deliberately a dependency: the countdowns move with today's date.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birth, saved, dayKey]);

  if (rows.length === 0) return null;
  const now = new Date();

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionLabel}>Your saved places</Text>
      <GlassCard style={styles.card}>
        {rows.map(({ city, status }, i) => {
          const color = status.planet ? THEME_STYLE[PLANET_THEME[status.planet]].color : Colors.textMuted;
          const area = status.planet ? THEME_LABEL_BY_PLANET[status.planet] : null;
          const line = !status.planet
            ? 'None of your lines pass close by'
            : status.now
              ? `${area} · active now, ${daysLeft(status.now.end, now)}`
              : status.next
                ? `${area} · active ${inDays(daysUntil(status.next.start, now))} (${formatWindow(status.next, now)})`
                : `${area} · no active dates in the next year`;
          return (
            <View key={city.name} style={[styles.row, i > 0 && styles.rowBorder]}>
              <Pressable
                onPress={() => onRemove(city)}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${city.name} from saved places`}
              >
                <Star size={18} color={Colors.accent} fill={Colors.accent} />
              </Pressable>
              <Pressable
                onPress={() => onOpen(city)}
                style={({ pressed }) => [styles.open, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${city.name}, ${city.country}. ${line}. Open.`}
              >
                <View style={styles.copy}>
                  <Text style={styles.name}>
                    {city.name} <Text style={styles.country}>{city.country}</Text>
                  </Text>
                  <Text style={[styles.status, status.now && { color }]}>{line}</Text>
                </View>
                <ChevronRight size={15} color={Colors.textMuted} />
              </Pressable>
            </View>
          );
        })}
      </GlassCard>
    </View>
  );
}

export default React.memo(SavedPlaces);

const createStyles = () => StyleSheet.create({
  wrap: { marginBottom: 24 },
  sectionLabel: { color: Colors.textPrimary, fontFamily: Fonts.display, fontSize: 22, fontWeight: '800', letterSpacing: -0.45, marginBottom: 12 },
  card: { paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 44 },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.bgCardBorder },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  pressed: { opacity: 0.75 },
  copy: { flex: 1, gap: 2 },
  name: { color: Colors.textPrimary, fontSize: 16, fontFamily: Fonts.display, fontWeight: '800' },
  country: { color: Colors.textMuted, fontSize: 12, fontWeight: '600' },
  status: { color: Colors.textSecondary, fontSize: 13, lineHeight: 18 },
});
