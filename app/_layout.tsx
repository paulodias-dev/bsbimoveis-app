import { useLoadResultView } from '@/features/discovery/viewPreference';
import { useLoadPreferences } from '@/components/ui/Kit';
import {
  useFonts,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import type { ErrorBoundaryProps } from 'expo-router';
import { SafeAreaView, Text, Pressable } from 'react-native';
import 'react-native-gesture-handler';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProviders } from '@/providers/AppProviders';
import { colors, typeScale } from '@/theme/tokens';

export const unstable_settings = { anchor: '(public)' };

export default function RootLayout() {
  useLoadPreferences();
  useLoadResultView();
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  if (!loaded && !error) return null;
  return (
    <AppProviders>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(public)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(account)" options={{ headerShown: false }} />
      </Stack>
    </AppProviders>
  );
}

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaView
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        gap: 16,
        backgroundColor: colors.surface,
      }}
    >
      <Text
        accessibilityRole="alert"
        style={{
          fontSize: typeScale.page,
          fontWeight: '700',
          textAlign: 'center',
          color: colors.text,
        }}
      >
        Não foi possível abrir esta tela.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={{ backgroundColor: colors.brand, borderRadius: 16, padding: 16 }}
      >
        <Text style={{ color: colors.white, fontWeight: '700' }}>Tentar novamente</Text>
      </Pressable>
    </SafeAreaView>
  );
}
