import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '@/features/queryClient';
import { onRestored, persistOptions } from '@/features/savedContent';
import { useSession } from '@/lib/session';
import { colors, scheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();
// The window colour behind every screen, so navigation transitions and the keyboard never flash white in dark mode.
void SystemUI.setBackgroundColorAsync(colors.background);

export default function RootLayout() {
  const { token, hydrated, hydrate } = useSession();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated) SplashScreen.hide();
  }, [hydrated]);

  if (!hydrated) return null;

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions} onSuccess={onRestored}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Protected guard={!!token}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!token}>
            <Stack.Screen name="welcome" />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
          </Stack.Protected>
        </Stack>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
