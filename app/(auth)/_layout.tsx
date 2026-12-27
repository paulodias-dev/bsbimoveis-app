import { Ionicons } from '@expo/vector-icons';
import { Redirect, Stack, router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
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

  if (isAuthenticated) return <Redirect href="/painel" />;

  return (
    <Stack
      screenOptions={{
        headerBackVisible: false,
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
