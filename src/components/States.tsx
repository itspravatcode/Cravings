import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '@/lib/api';
import { colors, font, radius, spacing } from '@/lib/theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

/** Gently pulsing grey block, standing in for content that's still loading. */
function Bone({ width, height, round }: { width: number | `${number}%`; height: number; round?: boolean }) {
  return <View style={{ width, height, borderRadius: round ? height / 2 : 6, backgroundColor: colors.skeleton }} />;
}

/** Card-shaped placeholders for lists, so the screen has its shape while the first page loads. */
export function SkeletonList({ count = 3, variant = 'card' }: { count?: number; variant?: 'card' | 'row' }) {
  const [pulse] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.55, duration: 650, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View style={{ opacity: pulse, gap: spacing.md }} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => variant === 'row' ? (
        <View key={i} style={[styles.skeletonCard, styles.skeletonRow]}>
          <Bone width={52} height={52} />
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Bone width="60%" height={14} />
            <Bone width="40%" height={11} />
          </View>
        </View>
      ) : (
        <View key={i} style={styles.skeletonCard}>
          <View style={styles.skeletonRow}>
            <Bone width={36} height={36} round />
            <View style={{ flex: 1, gap: 6 }}>
              <Bone width="45%" height={12} />
              <Bone width="25%" height={10} />
            </View>
          </View>
          <Bone width="80%" height={16} />
          <Bone width="55%" height={12} />
          <Bone width={110} height={34} round />
        </View>
      ))}
    </Animated.View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Icon name="cloud-offline-outline" size={40} color={colors.textMuted} />
      <Text style={styles.title}>{"Couldn't load this"}</Text>
      <Text style={styles.message}>{errorMessage(error)}</Text>
      {onRetry && <Button title="Try again" variant="secondary" size="sm" onPress={onRetry} />}
    </View>
  );
}

export function EmptyState({ icon, title, message, action }: { icon: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={styles.center}>
      <View style={styles.iconWrap}>
        <Icon name={icon} size={32} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm, minHeight: 240 },
  iconWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  title: { ...font.subheading, textAlign: 'center' },
  message: { ...font.small, textAlign: 'center', marginBottom: spacing.sm },
});
