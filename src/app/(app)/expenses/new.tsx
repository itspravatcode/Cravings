import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FilterBar } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, Loading } from '@/components/States';
import { TextField } from '@/components/TextField';
import { useAddExpense, type BillSubject } from '@/features/expenses';
import { useOfferRequests } from '@/features/pickups';
import { useParticipants } from '@/features/plans';
import { errorMessage } from '@/lib/api';
import { formatRupees, parseRupees, splitEqually } from '@/lib/money';
import { goBack } from '@/lib/nav';
import { useSession } from '@/lib/session';
import type { Id, UserSummary } from '@/lib/types';
import { colors, font, radius, spacing } from '@/lib/theme';

type Person = { user: UserSummary; detail?: string };
type Mode = 'equal' | 'exact';
const MAX_PAISE = 10_000_000;

/** Split a bill you paid: ?kind=plans|pickups&id=… */
export default function NewBill() {
  const params = useLocalSearchParams<{ kind: string; id: string }>();
  const id = Number(params.id);
  return params.kind === 'pickups' ? <PickupBill id={id} /> : <PlanBill id={id} />;
}

function PlanBill({ id }: { id: Id }) {
  const me = useSession((s) => s.user);
  const q = useParticipants(id);
  if (!q.data) return <Screen back title="Split a bill">{q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : <Loading />}</Screen>;
  return <BillForm subject={{ kind: 'plans', id }} people={q.data.filter((u) => u.id !== me?.id).map((user) => ({ user }))}
    defaultMode="equal" nobody="Nobody else has joined this plan yet." />;
}

function PickupBill({ id }: { id: Id }) {
  const q = useOfferRequests(id);
  if (!q.data) return <Screen back title="Split a bill">{q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : <Loading />}</Screen>;
  const byUser = new Map<Id, Person>();
  for (const r of q.data) {
    if (r.status !== 'ACCEPTED' && r.status !== 'COMPLETED') continue;
    const item = `${r.quantity} × ${r.itemName}`;
    const known = byUser.get(r.requester.id);
    byUser.set(r.requester.id, { user: r.requester, detail: known ? `${known.detail}, ${item}` : item });
  }
  // Everyone asked for something different, so exact amounts are the natural start.
  return <BillForm subject={{ kind: 'pickups', id }} people={[...byUser.values()]} defaultMode="exact" nobody="Accept a request first, then split what you paid." />;
}

function BillForm({ subject, people, defaultMode, nobody }: { subject: BillSubject; people: Person[]; defaultMode: Mode; nobody: string }) {
  const me = useSession((s) => s.user)!;
  const add = useAddExpense(subject);
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [totalText, setTotalText] = useState('');
  const [left, setLeft] = useState<ReadonlySet<Id>>(new Set()); // left out of an equal split
  const [amounts, setAmounts] = useState<Record<Id, string>>({});
  const [error, setError] = useState<string | null>(null);

  const everyone: Person[] = [{ user: me }, ...people];
  const included = everyone.filter((p) => !left.has(p.user.id));
  const equalTotal = parseRupees(totalText) ?? 0;
  // I come first, so any odd paise are mine.
  const equalParts = new Map(splitEqually(equalTotal, Math.max(1, included.length)).map((part, i) => [included[i]?.user.id, part]));
  const exact = (userId: Id) => parseRupees(amounts[userId] ?? '') ?? 0;
  const total = mode === 'equal' ? equalTotal : everyone.reduce((sum, p) => sum + exact(p.user.id), 0);
  const partOf = (userId: Id) => (mode === 'equal' ? equalParts.get(userId) ?? 0 : exact(userId));

  const submit = () => {
    const shares = people.map((p) => ({ userId: p.user.id, amountPaise: partOf(p.user.id) })).filter((s) => s.amountPaise > 0);
    const badAmount = mode === 'exact' && Object.values(amounts).some((a) => a.trim() !== '' && parseRupees(a) === null);
    if (!title.trim()) return setError('What was the bill for?');
    if (badAmount || (mode === 'equal' && parseRupees(totalText) === null)) return setError('Enter amounts like 250 or 99.50');
    if (shares.length === 0) return setError('Add an amount for at least one other person');
    if (total > MAX_PAISE) return setError(`A bill can be at most ${formatRupees(MAX_PAISE)}`);
    setError(null);
    add.mutate({ title: title.trim(), totalPaise: total, shares }, { onSuccess: goBack, onError: (e) => Alert.alert("Couldn't add the bill", errorMessage(e)) });
  };

  if (people.length === 0) return <Screen back title="Split a bill"><EmptyState icon="receipt-outline" title="Nobody to split with" message={nobody} /></Screen>;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen back title="Split a bill" footer={<Button title={total > 0 ? `Split ${formatRupees(total)}` : 'Split bill'} onPress={submit} loading={add.isPending} />}>
        <Text style={font.small}>For a bill you paid. Everyone else sees what they owe you.</Text>
        <TextField label="What was it for?" placeholder="Pizza and cola" value={title} onChangeText={setTitle} maxLength={80} />
        <FilterBar<Mode> options={[{ value: 'equal', label: 'Split equally' }, { value: 'exact', label: 'Exact amounts' }]} value={mode} onChange={setMode} />
        {mode === 'equal' && (
          <TextField label="Total bill (₹)" placeholder="0" keyboardType="decimal-pad" value={totalText} onChangeText={setTotalText} />
        )}
        <View>
          {everyone.map((p, i) => {
            const uid = p.user.id;
            const on = !left.has(uid);
            const name = uid === me.id ? 'You' : p.user.name;
            const label = (
              <>
                <Avatar user={p.user} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={font.body} numberOfLines={1}>{name}</Text>
                  {p.detail && <Text style={font.small} numberOfLines={2}>{p.detail}</Text>}
                </View>
              </>
            );
            return mode === 'equal' ? (
              <Pressable key={uid} style={[styles.person, i > 0 && styles.divider]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                onPress={() => setLeft((s) => { const next = new Set(s); if (!next.delete(uid)) next.add(uid); return next; })}>
                {label}
                <Text style={[styles.amount, !on && { color: colors.textMuted }]}>{on ? formatRupees(partOf(uid)) : 'Not in'}</Text>
                <Icon name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? colors.primary : colors.textMuted} />
              </Pressable>
            ) : (
              <View key={uid} style={[styles.person, i > 0 && styles.divider]}>
                {label}
                <View style={{ width: 120 }}>
                  <TextField placeholder="₹0" keyboardType="decimal-pad" value={amounts[uid] ?? ''} accessibilityLabel={`Amount for ${name}`}
                    onChangeText={(t) => setAmounts((a) => ({ ...a, [uid]: t }))} style={{ textAlign: 'right' }} />
                </View>
              </View>
            );
          })}
        </View>
        {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
        {!me.upiId && (
          <Pressable onPress={() => router.push('/me/edit')} style={styles.hint} accessibilityRole="button">
            <Icon name="wallet-outline" size={18} color={colors.primaryDark} />
            <Text style={[font.small, { flex: 1, color: colors.text }]}>Add your UPI ID so people can pay you in one tap</Text>
            <Icon name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  amount: { fontSize: 15, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  error: { fontSize: 13, color: colors.danger },
  hint: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.primarySoft },
});
