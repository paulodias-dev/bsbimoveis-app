import { usePainelStore } from '@/stores/usePainelStore';
import { Image, Pressable } from 'react-native';
import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Alert, FlatList, Linking, View } from 'react-native';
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
  const [expanded, expand] = useState<number>();
  const { properties, hydrate } = usePainelStore();
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  const covers = new Map(
    properties.map((p) => [p.id, p.cover_photo?.url ?? p.photos?.[0]?.url]),
  );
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
          const cover = l.property && covers.get(l.property.id);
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
            <Card
              style={{
                gap: 10,
                padding: 12,
                borderColor: l.read_at ? colors.border : '#b7dccc',
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: expanded === l.id }}
                onPress={() => expand(expanded === l.id ? undefined : l.id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                {cover ? (
                  <Image
                    source={{ uri: cover }}
                    style={{ width: 52, height: 56, borderRadius: 12 }}
                  />
                ) : (
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 23,
                      backgroundColor: colors.brandSoft,
                    }}
                  >
                    <Text style={{ color: colors.brand, fontSize: 19, fontWeight: '700' }}>
                      {l.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text
                    style={{ fontSize: 12, color: l.read_at ? colors.textMuted : colors.brand }}
                  >
                    {!l.read_at ? '● NOVO · ' : ''}
                    {new Date(l.created_at).toLocaleString('pt-BR')}
                  </Text>
                  <Text style={{ fontSize: 16, fontWeight: '700' }}>{l.name}</Text>
                  <Text
                    style={{ color: colors.textMuted }}
                    numberOfLines={expanded === l.id ? undefined : 2}
                  >
                    {l.message}
                  </Text>
                  {expanded === l.id && <Text selectable>{l.phone}</Text>}
                </View>
              </Pressable>
              {l.property && (
                <Text
                  style={{ color: colors.brandDark, fontWeight: '700' }}
                  onPress={() => setId(l.property!.id)}
                >
                  #{l.property.id} · {l.property.title}
                </Text>
              )}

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
