import { notifyManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { queryClient } from '@/features/queryClient';
import { colors, radius, spacing } from '@/lib/theme';
import { Icon } from './Icon';

type State = 'ok' | 'retrying' | 'outdated';

const subscribe = (onChange: () => void) => queryClient.getQueryCache().subscribe(notifyManager.batchCalls(onChange));

function getState(): State {
  let state: State = 'ok';
  for (const q of queryClient.getQueryCache().getAll()) {
    if (!q.isActive() || q.state.data === undefined) continue;
    if (q.state.fetchStatus === 'fetching' && q.state.fetchFailureCount > 0) return 'retrying';
    if (q.state.status === 'error') state = 'outdated';
  }
  return state;
}

/** A thin strip saying that what's on screen is a saved copy, while (or after) refreshing it fails. Usually renders nothing. */
export function ConnectionNotice() {
  const state = useSyncExternalStore(subscribe, getState, getState);
  if (state === 'ok') return null;
  return (
    <View style={styles.strip} accessibilityLiveRegion="polite">
      {state === 'retrying' ? <ActivityIndicator size="small" color={colors.primaryDark} /> : <Icon name="cloud-offline-outline" size={16} color={colors.primaryDark} />}
      <Text style={styles.text}>
        {state === 'retrying' ? 'Waking up the server. Showing saved content for now.' : "Couldn't refresh. Showing saved content."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.lg, marginVertical: spacing.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.primarySoft,
  },
  text: { flex: 1, fontSize: 13, color: colors.text },
});
