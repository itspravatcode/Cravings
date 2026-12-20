import { inviteCodeFrom, usePendingInvite } from '@/lib/invites';

/** Sends invite links to the join screen. Must never throw: it runs before the app is up. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  const code = inviteCodeFrom(path);
  if (!code) return path;
  // Signed out, the join screen is off limits: remember the code for after signing in.
  usePendingInvite.setState({ code });
  return `/groups/join?code=${code}`;
}
