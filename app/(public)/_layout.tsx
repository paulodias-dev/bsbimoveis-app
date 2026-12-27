import { Stack } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

export default function PublicLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="comparar"
        options={{ title: 'Comparar imóveis', headerBackTitle: 'Voltar' }}
      />
      <Stack.Screen
        name="imoveis/[id]"
        options={{
          title: 'Detalhes do imóvel',
          headerBackTitle: 'Voltar',
        }}
      />
    </Stack>
  );
}
