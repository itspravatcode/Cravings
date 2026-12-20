import { useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type RefreshControlProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { goBack } from '@/lib/nav';
import { colors, font, spacing } from '@/lib/theme';
import { ConnectionNotice } from './ConnectionNotice';
import { Icon } from './Icon';

type Props = {
  title?: string;
  back?: boolean;
  right?: ReactNode;
  scroll?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** Pull-to-refresh: the spinner shows until the returned promise settles. */
  onRefresh?: () => Promise<unknown>;
  footer?: ReactNode;
  children: ReactNode;
};

/** Page shell: safe area, cream background, optional back header and sticky footer. */
export function Screen({ title, back, right, scroll = true, refreshControl, onRefresh, footer, children }: Props) {
  const [refreshing, setRefreshing] = useState(false);
  const pull = onRefresh && (
    <RefreshControl refreshing={refreshing} {...refreshColors}
      onRefresh={() => { setRefreshing(true); void onRefresh().finally(() => setRefreshing(false)); }} />
  );
  const header = (title || back || right) && (
    <View style={styles.header}>
      {back && (
        <Pressable hitSlop={12} onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back">
          <Icon name="arrow-back" size={24} />
        </Pressable>
      )}
      <Text style={[styles.title, back && { fontSize: 20 }]} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {header}
      <ConnectionNotice />
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" refreshControl={refreshControl ?? pull}>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
      {footer && <View style={styles.footer}>{footer}</View>}
    </SafeAreaView>
  );
}

/** Spread onto any RefreshControl so the spinner matches the theme on both platforms. */
export const refreshColors = { tintColor: colors.primary, colors: [colors.primary], progressBackgroundColor: colors.surface };

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { ...font.heading, fontSize: 24, flex: 1 },
  content: { padding: spacing.lg, paddingTop: spacing.xs, gap: spacing.md, paddingBottom: spacing.xxl },
  footer: { padding: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.background },
});
