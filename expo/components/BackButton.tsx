import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import Colors from '@/constants/colors';

/**
 * For screens reached from another tab but not on the tab bar themselves (Forecast,
 * Birth chart): without it there was no visible way back, and no tab was highlighted.
 * Goes back to wherever the screen was opened from (the tab bar uses history order);
 * `fallback` is only for a cold start straight onto the screen.
 */
export default function BackButton({ fallback }: { fallback: string }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback as never))}
      hitSlop={10}
      style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <ArrowLeft size={18} color={Colors.textSecondary} />
      <Text style={[styles.text, { color: Colors.textSecondary }]}>Back</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 44, paddingRight: 12 },
  pressed: { opacity: 0.6 },
  text: { fontSize: 14, fontWeight: '700' },
});
