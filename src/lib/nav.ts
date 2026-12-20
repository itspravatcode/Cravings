import { router } from 'expo-router';

/** Back, or Home when this screen was the first one (opened from a link or a notification). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
