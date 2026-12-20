import { Alert, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { useRepeatingPlans, useStopRepeating } from '@/features/plans';
import { errorMessage } from '@/lib/api';
import { describeDays } from '@/lib/days';
import { formatWhen } from '@/lib/format';
import type { PlanSchedule } from '@/lib/types';
import { font, spacing } from '@/lib/theme';

export default function RepeatingPlans() {
  const q = useRepeatingPlans();
  const stop = useStopRepeating();
  const confirmStop = (s: PlanSchedule) => Alert.alert(`Stop repeating "${s.title}"?`, 'Plans already posted stay. No new ones will be created.', [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Stop', style: 'destructive', onPress: () => stop.mutate(s.id, { onError: (e) => Alert.alert("Couldn't stop it", errorMessage(e)) }) },
  ]);
  return (
    <Screen back title="Repeating plans" onRefresh={() => q.refetch()}>
      {q.isLoading ? <SkeletonList variant="row" count={2} /> : q.isError && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : !q.data?.length ? (
        <EmptyState icon="repeat-outline" title="No repeating plans" message="When you create a snack plan, choose the days it should repeat." />
      ) : q.data.map((s) => (
        <Card key={s.id} style={styles.card}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={font.subheading}>{s.title}</Text>
            <Text style={font.small}>{describeDays(s.days)} · {s.location} · {s.group.name}</Text>
            <Text style={font.small}>Next new plan: {formatWhen(s.nextStartsAt)}</Text>
          </View>
          <Button title="Stop" size="sm" variant="danger" onPress={() => confirmStop(s)} loading={stop.isPending && stop.variables === s.id} />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md } });
