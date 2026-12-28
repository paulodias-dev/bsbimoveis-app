import { useEffect, useRef } from 'react';
import { Redirect, Stack, usePathname } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useAuth } from '@/features/auth/AuthProvider';

export default function AccountLayout() {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const path = usePathname();
  const wasSignedIn = useRef(isAuthenticated);
  useEffect(() => {
    if (isAuthenticated) wasSignedIn.current = true;
  }, [isAuthenticated]);

  if (isBootstrapping) {
    return (
      <Screen>
        <StateView title="Validando sua sessão..." loading />
      </Screen>
    );
  }

  if (!isAuthenticated) {
    return (
      <Redirect
        href={wasSignedIn.current ? '/' : { pathname: '/entrar', params: { returnTo: path } }}
      />
    );
  }

  return (
    <Stack>
      <Stack.Screen name="painel" options={{ headerShown: false }} />
    </Stack>
  );
}
