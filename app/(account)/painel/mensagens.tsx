import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, FlatList, Linking, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { StateView } from '@/components/ui/StateView';
import { Chip } from '@/features/discovery/Filters';
import { useScope } from '@/features/discovery/queries';
import { apiClient } from '@/services/apiClient';
import { colors } from '@/theme/tokens';
import { filterLeads, phoneBR, readPayload } from '@/features/commerce/model';
import { useLeads } from '@/features/commerce/queries';

export default function MessagesScreen() {
  const owner = useScope();
  const { property } = useLocalSearchParams<{ property?: string }>();
  return <Inbox key={owner + '-' + property} owner={owner} property={Number(property) || 0} />;
}
function Inbox({ owner, property }: { owner: number | null; property: number }) {
  const client = useQueryClient(),
    query = useLeads();
  const [id, setId] = useState(property),
    [term, setTerm] = useState(''),
    [unread, setUnread] = useState(false);
  const messages = (query.data ?? []).filter((l) => !id || l.property?.id === id);
  const rows = filterLeads(messages, term, unread);
  const ids = rows.filter((r) => !r.read_at).map((r) => r.id);
  const read = useMutation({
    mutationFn: (ids: number[]) => apiClient.patch('/me/property-leads/read', readPayload(ids)),
    onSuccess: () => client.invalidateQueries({ queryKey: ['leads', owner] }),
    onError: (e) => Alert.alert('Falha ao atualizar leitura', e.message),
  });
  return (
    <Screen scroll={false} contentStyle={{ gap: 10, paddingBottom: 0 }}>
      <TextField
        label="Pesquisar contatos"
        placeholder="Nome, telefone, imóvel ou mensagem"
        value={term}
        onChangeText={setTerm}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Chip
          label={'Todos (' + messages.length + ')'}
          active={!unread}
          onPress={() => setUnread(false)}
        />
        <Chip
          label={'Não lidos (' + messages.filter((l) => !l.read_at).length + ')'}
          active={unread}
          onPress={() => setUnread(true)}
        />
        {!!id && <Chip label={'Imóvel #' + id + ' ×'} active onPress={() => setId(0)} />}
        {ids.length > 1 && !read.isPending && (
          <Chip
            label={'Marcar ' + ids.length + ' como lidos'}
            onPress={() =>
              Alert.alert(
                'Marcar contatos como lidos?',
                'A ação vale para os resultados filtrados.',
                [{ text: 'Cancelar' }, { text: 'Confirmar', onPress: () => read.mutate(ids) }],
              )
            }
          />
        )}
      </View>
      {query.isError && (
        <Chip
          label="Falha ao atualizar. Tentar novamente"
          onPress={() => void query.refetch()}
        />
      )}
      <FlatList
        data={rows}
        keyExtractor={(l) => String(l.id)}
        onRefresh={() => void query.refetch()}
        refreshing={query.isRefetching}
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        ListEmptyComponent={
          <StateView
            title={
              query.isLoading
                ? 'Buscando contatos…'
                : query.isError
                  ? 'Contatos indisponíveis'
                  : 'Nenhum contato encontrado'
            }
            loading={query.isLoading}
          />
        }
        renderItem={({ item: l }) => {
          const phone = phoneBR(l.phone ?? '');
          const open = async (link: string) => {
            try {
              await Linking.openURL(link);
              if (!l.read_at && !read.isPending) read.mutate([l.id]);
            } catch {
              Alert.alert('Não foi possível abrir este contato.');
            }
          };
          return (
            <Card style={{ gap: 9 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {!l.read_at ? '● NOVO · ' : ''}
                {new Date(l.created_at).toLocaleString('pt-BR')}
              </Text>
              <Text style={{ fontWeight: '900', fontSize: 18 }}>{l.name}</Text>
              <Text selectable>{l.phone}</Text>
              {l.property && (
                <Text
                  style={{ color: colors.brandDark, fontWeight: '700' }}
                  onPress={() => setId(l.property!.id)}
                >
                  #{l.property.id} · {l.property.title}
                </Text>
              )}
              <Text selectable style={{ lineHeight: 21 }}>
                {l.message}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                {!!phone && (
                  <>
                    <Chip
                      label="WhatsApp"
                      onPress={() => void open('https://wa.me/55' + phone)}
                    />
                    <Chip label="Ligar" onPress={() => void open('tel:+55' + phone)} />
                  </>
                )}
                {!l.read_at && !read.isPending && (
                  <Chip label="Marcar como lido" onPress={() => read.mutate([l.id])} />
                )}
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}
