import { afterLogin } from '@/navigation/destinations';
import { useGlobalSearchParams, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, Pressable } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { backOrHome } from '@/navigation/publicNavigation';
import { colors } from '@/theme/tokens';

function BackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={() => backOrHome(router)}
      style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}
    >
      <Ionicons name="chevron-back" size={24} color={colors.text} />
    </Pressable>
  );
}

function ReturnToOrigin() {
  // Keep the target stable while the outgoing stack observes the next URL.
  const { returnTo } = useGlobalSearchParams();
  const [target] = useState(() => afterLogin(returnTo));
  return <Redirect href={target as Href} />;
}

export default function AuthLayout() {
  const { isAuthenticated } = useAuth();
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (router.canGoBack()) return false;
        router.replace('/');
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  if (isAuthenticated) return <ReturnToOrigin />;

  return (
    <Stack
      screenOptions={{
        headerBackVisible: false,
        headerShadowVisible: false,
        headerTitle: '',
        headerLeft: () => <BackButton />,
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="entrar" options={{ title: 'Entrar' }} />
      <Stack.Screen name="cadastro" options={{ title: 'Criar conta' }} />
      <Stack.Screen name="recuperar-senha" options={{ title: 'Recuperar senha' }} />
    </Stack>
  );
}
