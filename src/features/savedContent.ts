import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import { useSession } from '@/lib/session';
import { storage } from '@/lib/storage';
import { failInterruptedSends } from './chat';
import { MAX_SAVED_AGE, queryClient } from './queryClient';

/**
 * Keeps a copy of recent content on the phone, so the app opens with the last feed, groups and chats straight away
 * and refreshes them behind the scenes (the free server can take two minutes to wake up).
 */

/** Change this whenever a saved response changes shape incompatibly: older copies are then ignored. */
const VERSION = '1';

/** Moderation and one-off lookups aren't worth keeping. */
const NOT_SAVED = new Set<unknown>(['invite', 'reports']);

type Paged = { pages: unknown[]; pageParams: unknown[] };
const isPaged = (d: unknown): d is Paged => !!d && typeof d === 'object' && Array.isArray((d as Paged).pages);

const persister = createAsyncStoragePersister({
  storage,
  key: 'cravings.content',
  throttleTime: 2000,
  serialize: (client) => JSON.stringify({
    ...client,
    clientState: {
      ...client.clientState,
      queries: client.clientState.queries.map((q) => ({
        ...q,
        state: {
          ...q.state,
          // A failed refresh still leaves good older data: save it as such.
          status: 'success', error: null, fetchFailureCount: 0, fetchFailureReason: null,
          // The first page of a long list is enough to open with.
          data: isPaged(q.state.data) ? { pages: q.state.data.pages.slice(0, 1), pageParams: q.state.data.pageParams.slice(0, 1) } : q.state.data,
        },
      })),
    },
  }),
});

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister,
  maxAge: MAX_SAVED_AGE,
  buster: VERSION,
  dehydrateOptions: {
    shouldDehydrateQuery: (q) => q.state.data !== undefined && !NOT_SAVED.has(q.queryKey[0]) && !NOT_SAVED.has(q.queryKey[2]),
    shouldDehydrateMutation: () => false,
  },
};

export const onRestored = () => failInterruptedSends();

// However the session ends (log out, expired token, deleted account), nothing of it stays on the phone.
useSession.subscribe((now, before) => {
  if (before.token && !now.token) {
    queryClient.clear();
    void persister.removeClient();
  }
});
