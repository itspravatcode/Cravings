import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api';

/** How long content is kept, in memory and on the phone. */
export const MAX_SAVED_AGE = 7 * 24 * 60 * 60 * 1000;

function shouldRetry(count: number, error: unknown) {
  if (!(error instanceof ApiError)) return count < 2;
  // Don't retry client errors (403/404/409...): they won't fix themselves.
  if (error.status >= 400 && error.status < 500) return false;
  // A sleeping server needs up to 2 minutes: keep knocking. No connection at all fails fast.
  return count < (error.code === 'TIMEOUT' || error.status >= 502 ? 8 : 2);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      // Must be at least as long as the saved copy lives, or restored content would be dropped at once.
      gcTime: MAX_SAVED_AGE,
      retry: shouldRetry,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    },
  },
});

/** Content changed somewhere: refresh every list that might show it. */
export function invalidateContent() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['feed'] }),
    queryClient.invalidateQueries({ queryKey: ['activity'] }),
    queryClient.invalidateQueries({ queryKey: ['me'] }),
  ]);
}
