import { afterLogin } from '@/navigation/destinations';
import { useGlobalSearchParams, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/features/auth/AuthProvider';
import { backOrHome } from '@/navigation/publicNavigation';
import { colors } from '@/theme/tokens';

function AuthHeader() {
  return (
    <SafeAreaView edges={['top']} style={{ backgroundColor: colors.surface }}>
      <View
        style={{
          height: 48,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 8,
          borderBottomWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => backOrHome(router)}
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
      </View>
    </SafeAreaView>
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
        header: () => <AuthHeader />,
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="entrar" options={{ title: 'Entrar' }} />
      <Stack.Screen name="cadastro" options={{ title: 'Criar conta' }} />
      <Stack.Screen name="recuperar-senha" options={{ title: 'Recuperar senha' }} />
    </Stack>
  );
}
