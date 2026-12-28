import { typeScale } from '@/theme/tokens';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Modal, ScrollView, View, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { apiClient } from '@/services/apiClient';
import { env } from '@/config/env';
import { documentText } from './account';

export function useTerms(enabled = true) {
  return useQuery({
    queryKey: ['terms-of-use'],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<{
        data: { title: string; version: number; content: string };
      }>('/legal-documents/terms-of-use', { signal, auth: false });
      const content = documentText(data.content);
      if (!Number.isSafeInteger(data.version) || data.version < 1 || !content)
        throw new Error('Termos indisponíveis.');
      return { ...data, content };
    },
  });
}
export function Terms() {
  const [open, setOpen] = useState(false);
  const query = useTerms(open);
  return (
    <View style={{ gap: 8 }}>
      <Button variant="secondary" label="Ler Termos de Uso" onPress={() => setOpen(true)} />
      {env.privacyUrl.startsWith('https://') && (
        <Button
          variant="secondary"
          label="Política de Privacidade"
          onPress={() =>
            void Linking.openURL(env.privacyUrl).catch(() =>
              Alert.alert('Não foi possível abrir a política.'),
            )
          }
        />
      )}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, padding: 20, gap: 16 }}>
          <Text
            accessibilityRole="header"
            style={{ fontWeight: '800', fontSize: typeScale.sheet }}
          >
            {query.data?.title || 'Termos de Uso'}
          </Text>
          {query.isError ? (
            <Button
              label="Falha ao consultar. Tentar novamente"
              onPress={() => void query.refetch()}
            />
          ) : query.data ? (
            <ScrollView key={query.data.version}>
              <Text>Versão {query.data.version}</Text>
              <Text selectable style={{ fontSize: 16, lineHeight: 25, marginTop: 16 }}>
                {query.data.content}
              </Text>
            </ScrollView>
          ) : (
            <Text>Carregando documento…</Text>
          )}
          <Button label="Voltar" onPress={() => setOpen(false)} />
        </SafeAreaView>
      </Modal>
    </View>
  );
}
