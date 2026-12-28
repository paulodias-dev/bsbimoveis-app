import { ResponseType, makeRedirectUri } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { env } from '@/config/env';
import { colors } from '@/theme/tokens';
import { getGoogleAuthErrorMessage } from './authMessages';

WebBrowser.maybeCompleteAuthSession();

interface GoogleAuthSessionButtonProps {
  disabled?: boolean;
  loading?: boolean;
  onAccessToken: (accessToken: string) => Promise<void>;
  onLoadingChange: (value: boolean) => void;
  onMessageChange: (value: string | null) => void;
}

export function GoogleAuthSessionButton({
  disabled = false,
  loading = false,
  onAccessToken,
  onLoadingChange,
  onMessageChange,
}: GoogleAuthSessionButtonProps) {
  const redirectUri = useMemo(
    () =>
      makeRedirectUri({
        scheme: 'bsbimoveis',
        path: 'oauthredirect',
      }),
    [],
  );

  const [request, , promptAsync] = Google.useAuthRequest({
    webClientId: env.googleWebClientId || undefined,
    androidClientId: env.googleAndroidClientId || undefined,
    iosClientId: env.googleIosClientId || undefined,
    responseType: ResponseType.Token,
    redirectUri,
    selectAccount: true,
  });

  async function handlePress() {
    onLoadingChange(true);
    onMessageChange(null);

    try {
      const result = await promptAsync();

      if (result.type === 'cancel' || result.type === 'dismiss') {
        return;
      }

      if (result.type !== 'success') {
        throw new Error('Não foi possível concluir o login com Google.');
      }

      const accessToken =
        result.authentication?.accessToken || result.params.access_token || '';

      if (!accessToken) {
        throw new Error('O Google nao retornou um token de acesso.');
      }

      await onAccessToken(accessToken);
    } catch (error) {
      onMessageChange(getGoogleAuthErrorMessage(error));
    } finally {
      onLoadingChange(false);
    }
  }

  return (
    <Button
      label={loading ? 'Conectando ao Google...' : 'Entrar com Google'}
      variant="secondary"
      icon={<Ionicons name="logo-google" size={18} color={colors.brandDark} />}
      disabled={disabled || !request}
      loading={loading}
      onPress={() => void handlePress()}
    />
  );
}
