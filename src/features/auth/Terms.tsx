import { typeScale } from '@/theme/tokens';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { apiClient } from '@/services/apiClient';
import { env } from '@/config/env';
import { documentText } from './account';
import { colors, spacing } from '@/theme/tokens';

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
  const openExternalDocument = (url: string, label: string) => {
    if (!url.startsWith('https://')) {
      Alert.alert(`${label} indisponível`, 'O endereço público ainda não foi configurado.');
      return;
    }

    void Linking.openURL(url).catch(() => Alert.alert(`Não foi possível abrir ${label.toLowerCase()}.`));
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.caption}>Leia os documentos antes de continuar:</Text>
      <View style={styles.links}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Ler Termos de Uso"
          hitSlop={6}
          onPress={() => setOpen(true)}
          style={styles.linkButton}
        >
          <Text style={styles.link}>Termos de Uso</Text>
        </Pressable>
        <Text style={styles.separator}>·</Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Política de Privacidade"
          hitSlop={6}
          onPress={() => openExternalDocument(env.privacyUrl, 'Política de Privacidade')}
          style={styles.linkButton}
        >
          <Text style={styles.link}>Política de Privacidade</Text>
        </Pressable>
        <Text style={styles.separator}>·</Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Página de exclusão de conta"
          hitSlop={6}
          onPress={() => openExternalDocument(env.accountDeletionUrl, 'página de exclusão')}
          style={styles.linkButton}
        >
          <Text style={styles.link}>Excluir conta</Text>
        </Pressable>
      </View>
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

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.xs,
  },
  linkButton: {
    minHeight: 36,
    justifyContent: 'center',
  },
  link: {
    color: colors.brandDark,
    fontSize: 13,
    fontWeight: '800',
  },
  separator: {
    color: colors.textMuted,
    fontSize: 13,
  },
});
