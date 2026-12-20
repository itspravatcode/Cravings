import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDeleteExpense, useExpenses, useSetPaid, type BillSubject } from '@/features/expenses';
import { errorMessage } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { formatRupees, upiLink } from '@/lib/money';
import { useSession } from '@/lib/session';
import type { Expense, ExpenseShare } from '@/lib/types';
import { colors, font, spacing } from '@/lib/theme';
import { Avatar } from './Avatar';
import { StatusBadge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';

const fail = (e: unknown) => Alert.alert("Couldn't update the bill", errorMessage(e));

/** Bills on a plan or pickup, with a button to add one when that makes sense. Hidden while there's nothing to show. */
export function BillsSection({ subject, canAdd }: { subject: BillSubject; canAdd: boolean }) {
  const { data } = useExpenses(subject);
  const bills = data ?? [];
  if (bills.length === 0 && !canAdd) return null;
  return (
    <View style={{ gap: spacing.md }}>
      <Text style={font.subheading}>Bills</Text>
      {bills.map((b) => <BillCard key={b.id} bill={b} />)}
      {canAdd && (
        <Button title={bills.length ? 'Add another bill' : 'Split a bill'} variant="outline" icon="receipt-outline"
          onPress={() => router.push(`/expenses/new?kind=${subject.kind}&id=${subject.id}`)} />
      )}
    </View>
  );
}

export function BillCard({ bill, showSubject }: { bill: Expense; showSubject?: boolean }) {
  const me = useSession((s) => s.user);
  const setPaid = useSetPaid();
  const del = useDeleteExpense();
  const isPayer = bill.payer.id === me?.id;
  const mine = bill.shares.find((s) => s.user.id === me?.id);

  const toggle = (s: ExpenseShare) => setPaid.mutate({ expenseId: bill.id, userId: s.user.id, paid: !s.paidAt }, { onError: fail });
  const confirmDelete = () => Alert.alert('Delete this bill?', 'It disappears for everyone on it, including who has paid.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => del.mutate(bill.id, { onError: fail }) },
  ]);
  const openSubject = () => router.push(bill.planId ? `/plans/${bill.planId}` : `/pickups/${bill.pickupOfferId}`);

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={font.subheading}>{bill.title}</Text>
          <Text style={font.small}>{isPayer ? 'You' : bill.payer.name} paid{bill.totalPaise != null ? ` ${formatRupees(bill.totalPaise)}` : ''} · {timeAgo(bill.createdAt)}</Text>
        </View>
        {isPayer && (
          <Pressable onPress={confirmDelete} hitSlop={12} disabled={del.isPending} accessibilityRole="button" accessibilityLabel="Delete bill">
            <Icon name="trash-outline" size={20} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>
      {showSubject && (
        <Pressable onPress={openSubject} style={styles.row} accessibilityRole="link">
          <Text style={[font.small, { flex: 1 }]} numberOfLines={1}>{bill.subjectTitle} · {bill.group.name}</Text>
          <Icon name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      )}
      {bill.shares.map((s) => {
        const canToggle = isPayer || s.user.id === me?.id;
        return (
          <Pressable key={s.user.id} style={styles.row} disabled={!canToggle || setPaid.isPending} onPress={() => toggle(s)}
            accessibilityRole="checkbox" accessibilityState={{ checked: !!s.paidAt, disabled: !canToggle }}
            accessibilityLabel={`${s.user.name}, ${formatRupees(s.amountPaise)}, ${s.paidAt ? 'paid' : 'not paid'}`}>
            <Avatar user={s.user} size={32} />
            <Text style={[font.body, { flex: 1 }]} numberOfLines={1}>{s.user.id === me?.id ? 'You' : s.user.name}</Text>
            <Text style={[styles.amount, !!s.paidAt && styles.settled]}>{formatRupees(s.amountPaise)}</Text>
            {canToggle ? <Icon name={s.paidAt ? 'checkbox' : 'square-outline'} size={24} color={s.paidAt ? colors.success : colors.textMuted} />
              : <StatusBadge label={s.paidAt ? 'Paid' : 'Not paid'} tone={s.paidAt ? 'good' : 'neutral'} />}
          </Pressable>
        );
      })}
      {mine && !mine.paidAt && <PayActions bill={bill} share={mine} busy={setPaid.isPending} onPaid={() => toggle(mine)} />}
    </Card>
  );
}

/** For the person who owes. The app can't see the payment, so they tick it themselves afterwards. */
function PayActions({ bill, share, busy, onPaid }: { bill: Expense; share: ExpenseShare; busy: boolean; onPaid: () => void }) {
  const upiId = bill.payerUpiId;
  const copy = async () => {
    if (!upiId) return;
    await Clipboard.setStringAsync(upiId);
    Alert.alert('UPI ID copied', `Pay ${formatRupees(share.amountPaise)} to ${upiId} in your UPI app.`);
  };
  const pay = async () => {
    if (!upiId) return;
    try {
      await Linking.openURL(upiLink({ upiId, name: bill.payer.name, paise: share.amountPaise, note: bill.title }));
    } catch {
      Alert.alert('No UPI app found', `You can pay ${bill.payer.name} at ${upiId}.`, [{ text: 'Copy UPI ID', onPress: () => void copy() }, { text: 'OK' }]);
    }
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.actions}>
        {upiId && <Button title={`Pay ${formatRupees(share.amountPaise)}`} style={{ flex: 1 }} onPress={() => void pay()} />}
        <Button title="Mark as paid" variant="outline" style={{ flex: 1 }} loading={busy} onPress={onPaid} />
      </View>
      {upiId ? (
        <Pressable onPress={() => void copy()} style={styles.copy} accessibilityRole="button">
          <Icon name="copy-outline" size={14} color={colors.primaryDark} />
          <Text style={styles.copyText}>UPI app says no? Copy {upiId}</Text>
        </Pressable>
      ) : (
        <Text style={font.small}>{bill.payer.name} hasn’t added a UPI ID. Pay them directly, then mark it as paid.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  amount: { fontSize: 15, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  settled: { color: colors.textMuted, textDecorationLine: 'line-through' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  copy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  copyText: { fontSize: 13, color: colors.primaryDark, fontWeight: '600' },
});
