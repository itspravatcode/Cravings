import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Expense, Id } from '@/lib/types';
import { queryClient } from './queryClient';

/** What a bill is split for. */
export type BillSubject = { kind: 'plans' | 'pickups'; id: Id };
export type ExpenseInput = { title: string; totalPaise: number; shares: { userId: Id; amountPaise: number }[] };

const refreshBills = () => Promise.all([
  queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  queryClient.invalidateQueries({ queryKey: ['me', 'expenses'] }),
  queryClient.invalidateQueries({ queryKey: ['activity'] }),
]);

export function useExpenses({ kind, id }: BillSubject) {
  return useQuery({ queryKey: ['expenses', kind, id], queryFn: () => api.get<Expense[]>(`/${kind}/${id}/expenses`) });
}

/** Bills I still owe on, or am still owed for. */
export function useOpenExpenses() {
  return useQuery({ queryKey: ['me', 'expenses'], queryFn: () => api.get<Expense[]>('/me/expenses') });
}

export function useAddExpense({ kind, id }: BillSubject) {
  return useMutation({
    mutationFn: (input: ExpenseInput) => api.post<Expense>(`/${kind}/${id}/expenses`, input),
    onSuccess: refreshBills,
  });
}

export function useDeleteExpense() {
  return useMutation({ mutationFn: (id: Id) => api.delete<void>(`/expenses/${id}`), onSuccess: refreshBills });
}

export function useSetPaid() {
  return useMutation({
    mutationFn: ({ expenseId, userId, paid }: { expenseId: Id; userId: Id; paid: boolean }) => {
      const path = `/expenses/${expenseId}/shares/${userId}/paid`;
      return paid ? api.put<Expense>(path, {}) : api.delete<Expense>(path);
    },
    onSuccess: refreshBills,
  });
}
