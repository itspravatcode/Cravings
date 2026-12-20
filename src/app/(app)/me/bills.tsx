import { StyleSheet, Text, View } from 'react-native';
import { BillCard } from '@/components/Bills';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { useOpenExpenses } from '@/features/expenses';
import { formatRupees } from '@/lib/money';
import { useSession } from '@/lib/session';
import { colors, font, spacing } from '@/lib/theme';

/** Everything still to be settled, in both directions. */
export default function Bills() {
  const me = useSession((s) => s.user);
  const q = useOpenExpenses();
  const bills = q.data ?? [];
  const owedToMe = bills.filter((b) => b.payer.id === me?.id);
  const iOwe = bills.filter((b) => b.payer.id !== me?.id);
  const unpaid = (list: typeof bills, mineOnly: boolean) => list.flatMap((b) => b.shares)
    .filter((s) => !s.paidAt && (!mineOnly || s.user.id === me?.id)).reduce((sum, s) => sum + s.amountPaise, 0);

  return (
    <Screen back title="Bills" onRefresh={() => q.refetch()}>
      {q.isLoading ? <SkeletonList count={2} /> : q.isError && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : bills.length === 0 ? (
        <EmptyState icon="receipt-outline" title="All settled" message="To split a bill, open a plan you joined or a pickup you made and tap Split a bill." />
      ) : (
        <>
          <View style={styles.totals}>
            <Total label="You owe" paise={unpaid(iOwe, true)} />
            <Total label="You're owed" paise={unpaid(owedToMe, false)} />
          </View>
          {iOwe.length > 0 && <Text style={font.subheading}>You owe</Text>}
          {iOwe.map((b) => <BillCard key={b.id} bill={b} showSubject />)}
          {owedToMe.length > 0 && <Text style={font.subheading}>{"You're owed"}</Text>}
          {owedToMe.map((b) => <BillCard key={b.id} bill={b} showSubject />)}
        </>
      )}
    </Screen>
  );
}

function Total({ label, paise }: { label: string; paise: number }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={font.small}>{label}</Text>
      <Text style={styles.total}>{formatRupees(paise)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.sm },
  total: { fontSize: 24, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
});
