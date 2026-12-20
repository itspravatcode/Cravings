import { router, Stack, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useChatConnection } from '@/features/chat';
import { usePushNotifications } from '@/features/notifications';
import { useMe } from '@/features/auth';
import { TermsGate } from '@/components/TermsGate';
import { usePendingInvite } from '@/lib/invites';
import { useSession } from '@/lib/session';
import { colors } from '@/lib/theme';

export default function AppLayout() {
  useChatConnection();
  usePushNotifications();
  useMe(); // keeps the cached profile (and termsAccepted) fresh
  const termsAccepted = useSession((s) => s.user?.termsAccepted);
  if (termsAccepted === false) return <TermsGate />;
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      <ResumeInvite />
    </>
  );
}

/** Runs once after signing in (or accepting the terms): carries on with an invite link opened before that. */
function ResumeInvite() {
  const pathname = usePathname();
  const atStart = useRef(pathname);
  useEffect(() => {
    const { code } = usePendingInvite.getState();
    if (code && atStart.current !== '/groups/join') router.push(`/groups/join?code=${code}`);
  }, []);
  return null;
}
