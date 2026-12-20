import { useInfiniteQuery, useMutation, useQuery, type InfiniteData } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '@/lib/api';
import { chatSocket, type ServerFrame } from '@/lib/chatSocket';
import { uploadPhoto } from '@/lib/images';
import { useSession } from '@/lib/session';
import type { ChatMessage, ChatUnread, Id, LocalMessage, MessagePage, QuotedMessage, Reaction } from '@/lib/types';
import { queryClient } from './queryClient';

type Pages = InfiniteData<MessagePage, Id | null>;

const chatKey = (groupId: Id) => ['chat', groupId] as const;
const UNREAD_KEY = ['chat', 'unread'] as const;

/** The chat screen currently on screen, so incoming messages there count as read instead of unread. */
let openChat: Id | null = null;
export function setOpenChat(groupId: Id | null) {
  openChat = groupId;
}
export function getOpenChat() {
  return openChat;
}

function newClientId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Insert or replace a message in the cached history (newest first), matching by id or by our clientId. */
function upsert(groupId: Id, msg: LocalMessage) {
  queryClient.setQueryData<Pages>(chatKey(groupId), (data) => {
    if (!data) return data;
    const matches = (m: LocalMessage) => m.id === msg.id || (!!msg.clientId && m.clientId === msg.clientId);
    if (data.pages.some((p) => p.items.some(matches))) {
      return { ...data, pages: data.pages.map((p) => ({ ...p, items: p.items.map((m) => (matches(m) ? { ...msg, localImage: msg.localImage ?? (m as LocalMessage).localImage } : m)) })) };
    }
    const [first, ...rest] = data.pages;
    return { ...data, pages: [{ ...first, items: [msg, ...first.items] }, ...rest] };
  });
}

function updateAll(groupId: Id, change: (m: LocalMessage) => LocalMessage) {
  queryClient.setQueryData<Pages>(chatKey(groupId), (data) =>
    data && { ...data, pages: data.pages.map((p) => ({ ...p, items: p.items.map(change) })) });
}

function findMessage(groupId: Id, test: (m: LocalMessage) => boolean): LocalMessage | undefined {
  return queryClient.getQueryData<Pages>(chatKey(groupId))?.pages.flatMap((p) => p.items).find(test);
}

function setReactions(groupId: Id, messageId: Id, reactions: Reaction[]) {
  updateAll(groupId, (m) => (m.id === messageId ? { ...m, reactions } : m));
}

/** Blanks a message, and any quotes of it in replies. */
function markDeleted(groupId: Id, messageId: Id) {
  updateAll(groupId, (m) => {
    if (m.id === messageId) return { ...m, deleted: true, body: null, imageUrl: null, localImage: undefined, replyTo: null, reactions: [] };
    if (m.replyTo?.id === messageId) return { ...m, replyTo: { ...m.replyTo, deleted: true, body: null, hasImage: false } };
    return m;
  });
}

/** Messages that were on their way when the app was closed can't finish by themselves: offer to retry them. */
export function failInterruptedSends() {
  for (const [key] of queryClient.getQueriesData<Pages>({ queryKey: ['chat'] })) {
    if (typeof key[1] === 'number') updateAll(key[1], (m) => (m.pending === 'sending' ? { ...m, pending: 'failed' } : m));
  }
}

/** A page of history. The newest one keeps our messages the server doesn't have yet (still sending, or failed). */
async function fetchPage(groupId: Id, before: Id | null): Promise<MessagePage> {
  const page = await api.get<MessagePage>(`/groups/${groupId}/messages`, { before, limit: 30 });
  if (before !== null) return page;
  const sent = new Set(page.items.map((m) => m.clientId));
  const waiting = (queryClient.getQueryData<Pages>(chatKey(groupId))?.pages ?? [])
    .flatMap((p) => p.items as LocalMessage[]).filter((m) => m.pending && !sent.has(m.clientId));
  return waiting.length ? { ...page, items: [...waiting, ...page.items] } : page;
}

function onFrame(frame: ServerFrame) {
  switch (frame.type) {
    case 'ready':
      // We may have missed messages while disconnected: refresh whatever is cached.
      void queryClient.invalidateQueries({ queryKey: ['chat'] });
      break;
    case 'message': {
      const m = frame.message;
      upsert(m.groupId, m);
      const mine = m.sender?.id === useSession.getState().user?.id;
      if (m.groupId === openChat && !mine) void markRead(m.groupId, m.id);
      else if (!mine) void queryClient.invalidateQueries({ queryKey: UNREAD_KEY });
      break;
    }
    case 'reactions':
      setReactions(frame.groupId, frame.messageId, frame.reactions);
      break;
    case 'deleted':
      markDeleted(frame.groupId, frame.messageId);
      void queryClient.invalidateQueries({ queryKey: UNREAD_KEY });
      break;
  }
}

/** Mount once inside the signed-in area: keeps the socket connected for the current session. */
export function useChatConnection() {
  const token = useSession((s) => s.token);
  useEffect(() => {
    if (!token) return;
    const unsubscribe = chatSocket.subscribe(onFrame);
    chatSocket.start(token);
    return () => {
      unsubscribe();
      chatSocket.stop();
      lastMarked = {};
    };
  }, [token]);
}

export function useMessages(groupId: Id) {
  return useInfiniteQuery({
    queryKey: chatKey(groupId),
    initialPageParam: null as Id | null,
    queryFn: ({ pageParam }) => fetchPage(groupId, pageParam),
    getNextPageParam: (last) => (last.hasMore ? last.items[last.items.length - 1]?.id ?? null : null),
    // Pushed messages keep the cache fresh; don't refetch whole history on every focus.
    staleTime: Infinity,
  });
}

export function useChatUnread() {
  return useQuery({ queryKey: UNREAD_KEY, queryFn: () => api.get<ChatUnread>('/chats/unread'), refetchInterval: 120_000 });
}

let lastMarked: Record<Id, Id> = {};
export async function markRead(groupId: Id, messageId: Id) {
  if (messageId <= 0 || (lastMarked[groupId] ?? 0) >= messageId) return;
  lastMarked = { ...lastMarked, [groupId]: messageId };
  try {
    await api.post<void>(`/groups/${groupId}/messages/read`, { messageId });
  } finally {
    void queryClient.invalidateQueries({ queryKey: UNREAD_KEY });
  }
}

export type Outgoing = { body: string; localImage?: string; replyTo?: QuotedMessage };

function useSendMessage(groupId: Id) {
  return useMutation({
    mutationFn: async ({ body, localImage, replyTo, clientId }: Outgoing & { clientId: string }) =>
      api.post<ChatMessage>(`/groups/${groupId}/messages`, {
        body: body || undefined,
        imageUrl: localImage ? await uploadPhoto(localImage) : undefined,
        replyToId: replyTo?.id,
        clientId,
      }),
    onMutate: ({ body, localImage, replyTo, clientId }) => {
      const me = useSession.getState().user;
      const local: LocalMessage = {
        id: -Date.now(), groupId, body: body || null, imageUrl: null, localImage, replyTo: replyTo ?? null, reactions: [], clientId,
        deleted: false, createdAt: new Date().toISOString(), pending: 'sending',
        sender: me && { id: me.id, name: me.name, username: me.username, avatarUrl: me.avatarUrl },
      };
      upsert(groupId, local);
      return local;
    },
    onSuccess: (msg) => upsert(groupId, msg),
    onError: (_e, _input, local) => {
      if (!local) return;
      // The answer may have been lost after the server saved it, in which case the socket already delivered it.
      const known = findMessage(groupId, (m) => m.clientId === local.clientId);
      if (!known || known.pending) upsert(groupId, { ...local, pending: 'failed' });
    },
  });
}

/** Send a new message, or resend a failed one with its original clientId (the server de-duplicates). */
export function useChatSender(groupId: Id) {
  const send = useSendMessage(groupId);
  return {
    send: (message: Outgoing) => send.mutate({ ...message, clientId: newClientId() }),
    retry: (m: LocalMessage) => m.clientId && send.mutate({
      body: m.body ?? '', localImage: m.localImage, replyTo: m.replyTo ?? undefined, clientId: m.clientId,
    }),
  };
}

/** The reactions the server accepts. */
export const REACTIONS = ['👍', '❤️', '😂', '😮', '😋', '🙏'];

/** Everyone has at most one reaction per message: choosing another replaces it, null takes it back. */
export function useReact(groupId: Id) {
  return useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: Id; emoji: string | null }) =>
      emoji ? api.put<Reaction[]>(`/messages/${messageId}/reaction`, { emoji }) : api.delete<Reaction[]>(`/messages/${messageId}/reaction`),
    onMutate: ({ messageId, emoji }) => {
      const me = useSession.getState().user;
      const message = findMessage(groupId, (m) => m.id === messageId);
      if (!me || !message) return;
      const next = message.reactions
        .map((r) => ({ ...r, userIds: r.userIds.filter((id) => id !== me.id) }))
        .filter((r) => r.userIds.length > 0 || r.emoji === emoji);
      if (emoji) {
        const same = next.find((r) => r.emoji === emoji);
        if (same) same.userIds.push(me.id);
        else next.push({ emoji, userIds: [me.id] });
      }
      setReactions(groupId, messageId, next);
      return message.reactions;
    },
    onSuccess: (reactions, { messageId }) => setReactions(groupId, messageId, reactions),
    onError: (_e, { messageId }, before) => before && setReactions(groupId, messageId, before),
  });
}

export function useDeleteMessage(groupId: Id) {
  return useMutation({
    mutationFn: (messageId: Id) => api.delete<void>(`/messages/${messageId}`),
    onSuccess: (_r, messageId) => markDeleted(groupId, messageId),
  });
}

/** Remove a failed message the user gave up on. */
export function discardMessage(groupId: Id, clientId: string) {
  queryClient.setQueryData<Pages>(chatKey(groupId), (data) =>
    data && { ...data, pages: data.pages.map((p) => ({ ...p, items: p.items.filter((m) => m.clientId !== clientId || !m.pending) })) });
}
