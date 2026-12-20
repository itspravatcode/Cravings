import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dayOf, DAYS, EVERY_DAY, WEEKDAYS } from '@/lib/days';
import type { DayOfWeek } from '@/lib/types';
import { colors, font, spacing } from '@/lib/theme';
import { Chip } from './Chip';

type Mode = 'never' | 'weekdays' | 'daily' | 'custom';

/** Which weekdays a plan repeats on. An empty list means it doesn't. */
export function RepeatField({ value, onChange, startsAt }: { value: DayOfWeek[]; onChange: (days: DayOfWeek[]) => void; startsAt: Date | null }) {
  const [mode, setMode] = useState<Mode>('never');
  const pick = (m: Mode) => {
    setMode(m);
    onChange(m === 'never' ? [] : m === 'weekdays' ? WEEKDAYS : m === 'daily' ? EVERY_DAY : [dayOf(startsAt ?? new Date())]);
  };
  const toggle = (d: DayOfWeek) => {
    const next = value.includes(d) ? value.filter((x) => x !== d) : [...value, d];
    if (next.length > 0) onChange(next); // to stop repeating, choose Never
  };
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Repeat</Text>
      <View style={styles.row}>
        <Chip label="Never" selected={mode === 'never'} onPress={() => pick('never')} />
        <Chip label="Weekdays" selected={mode === 'weekdays'} onPress={() => pick('weekdays')} />
        <Chip label="Every day" selected={mode === 'daily'} onPress={() => pick('daily')} />
        <Chip label="Pick days" selected={mode === 'custom'} onPress={() => pick('custom')} />
      </View>
      {mode === 'custom' && (
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          {DAYS.map((d) => {
            const on = value.includes(d.value);
            return (
              <Pressable key={d.value} onPress={() => toggle(d.value)} style={[styles.day, on && styles.dayOn]}
                accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={d.short}>
                <Text style={[styles.dayText, on && { color: colors.onPrimary }]}>{d.letter}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {mode !== 'never' && (
        <Text style={font.small}>A new plan is posted at 8 AM on each day, or at 6 PM the evening before if it starts before 10 AM.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  day: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
});
