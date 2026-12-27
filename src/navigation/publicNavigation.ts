import type { router } from 'expo-router';

export function backOrHome(navigation: Pick<typeof router, 'canGoBack' | 'back' | 'replace'>) {
  // Pop instead of rebuilding the listing, preserving its filters and scroll position.
  if (navigation.canGoBack()) navigation.back();
  else navigation.replace('/');
}
