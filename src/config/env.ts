function normalizeUrl(value: string | undefined, fallback: string): string {
  return (value?.trim() || fallback).replace(/\/+$/, '');
}

export type GoogleAuthMode = 'native' | 'authsession' | 'disabled';

function normalizeGoogleAuthMode(value: string | undefined): GoogleAuthMode {
  const normalized = value?.trim().toLowerCase();

  if (normalized === 'authsession' || normalized === 'disabled') {
    return normalized;
  }

  return 'native';
}

export const env = {
  privacyUrl: normalizeUrl(
    process.env.EXPO_PUBLIC_PRIVACY_URL,
    'https://bsbimoveis.com.br/politica-de-privacidade',
  ),
  accountDeletionUrl: normalizeUrl(
    process.env.EXPO_PUBLIC_ACCOUNT_DELETION_URL,
    'https://bsbimoveis.com.br/exclusao-de-conta',
  ),
  googleIosScheme: process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim() || '',
  mapsAndroidKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY?.trim() || '',
  apiBaseUrl: normalizeUrl(
    process.env.EXPO_PUBLIC_API_BASE_URL,
    'https://host.bsbimoveis.com.br/api',
  ),
  frontendUrl: normalizeUrl(process.env.EXPO_PUBLIC_FRONTEND_URL, 'https://bsbimoveis.com.br'),
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '',
  googleAndroidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || '',
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || '',
  googleAuthMode: normalizeGoogleAuthMode(process.env.EXPO_PUBLIC_GOOGLE_AUTH_MODE),
};
