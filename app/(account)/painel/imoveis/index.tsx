import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, ScrollView, Text, View } from 'react-native';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { Chip } from '@/features/discovery/Filters';
import { removeComparison } from '@/features/discovery/Actions';
import { filterPortfolio, status, labels } from '@/features/properties/portfolio';
import { clearPropertyDraft } from '@/features/properties/form/propertyDraftStorage';
import { updateProperty } from '@/features/properties/propertyService';
import { apiClient } from '@/services/apiClient';
import { usePainelStore } from '@/stores/usePainelStore';
import { colors } from '@/theme/tokens';
import type { Property } from '@/types/api';
import { getErrorMessage } from '@/utils/format';

const row = { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 } as const;
export default function MyPropertiesScreen() {
  const { properties, isLoading, error, hydrate } = usePainelStore();
  const { user } = useAuth();
  const client = useQueryClient();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<keyof typeof labels | 'all'>('all');
  const [busy, setBusy] = useState<number | null>(null);
  const pending = useRef(false);
  useEffect(() => {
    void hydrate(true);
  }, [hydrate]);
  const items = useMemo(
    () => filterPortfolio(properties, query, filter),
    [properties, query, filter],
  );
  async function change(p: Property, remove: boolean) {
    if (pending.current || !user || p.user_id !== user.id) return;
    pending.current = true;
    setBusy(p.id);
    try {
      if (remove) {
        await apiClient.delete('/properties/' + p.id);
        removeComparison(p.id);
        await clearPropertyDraft(user.id, p.id).catch(() => undefined);
      } else if (p.publication_status === 'approved') {
        await updateProperty(p.id, { is_published: !p.is_published });
      }
      await Promise.all([
        hydrate(true),
        client.invalidateQueries({ queryKey: ['discovery'] }),
        client.invalidateQueries({ queryKey: ['featured'] }),
        client.invalidateQueries({ queryKey: ['subscription'] }),
      ]);
    } catch (e) {
      Alert.alert('Falha ao alterar anúncio', getErrorMessage(e));
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }
  return (
    <Screen scroll={false} contentStyle={{ paddingBottom: 0, gap: 10 }}>
      <View style={{ ...row, justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 22, fontWeight: '900', color: colors.text }}>
          Meus imóveis
        </Text>
        <Button label="Novo imóvel" onPress={() => router.push('/painel/imoveis/novo')} />
      </View>
      <TextField
        label="Buscar na carteira"
        placeholder="Código, título, bairro ou cidade"
        value={query}
        onChangeText={setQuery}
      />
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6 }}
        >
          <Chip
            label={'Todos (' + properties.length + ')'}
            active={filter === 'all'}
            onPress={() => setFilter('all')}
          />
          {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
            <Chip
              key={k}
              label={labels[k] + ' (' + properties.filter((p) => status(p) === k).length + ')'}
              active={filter === k}
              onPress={() => setFilter(k)}
            />
          ))}
        </ScrollView>
      </View>
      {error && <Chip label={error + ' Repetir'} onPress={() => void hydrate(true)} />}
      <FlatList
        data={items}
        keyExtractor={(p) => String(p.id)}
        refreshing={isLoading}
        onRefresh={() => void hydrate(true)}
        contentContainerStyle={{ gap: 18, paddingBottom: 30 }}
        ListEmptyComponent={
          <StateView
            loading={isLoading}
            title={
              isLoading
                ? 'Carregando carteira…'
                : error
                  ? 'Carteira indisponível'
                  : 'Nenhum imóvel encontrado'
            }
          />
        }
        renderItem={({ item: p }) => {
          const edit = () =>
            router.push({ pathname: '/painel/imoveis/[id]/editar', params: { id: p.id } });
          const approved = p.publication_status === 'approved';
          return (
            <View style={{ gap: 9, padding: 12, backgroundColor: 'white', borderRadius: 20 }}>
              <View style={{ ...row, justifyContent: 'space-between' }}>
                <Text
                  style={{
                    fontWeight: '800',
                    color: status(p) === 'rejected' ? colors.danger : colors.brandDark,
                  }}
                >
                  {labels[status(p)]} · #{p.id}
                </Text>
                <Text style={{ color: colors.textMuted }}>
                  {p.views_count} visitas · {p.favorites_count} favoritos
                </Text>
              </View>
              {status(p) === 'rejected' && (
                <Text style={{ color: colors.danger }}>
                  {p.publication_rejection_reason || 'Revise o anúncio antes de reenviar.'}
                </Text>
              )}
              <PropertyCard property={p} discovery={false} onPress={edit} />
              <Chip
                label="Contatos"
                onPress={() =>
                  router.push({ pathname: '/painel/mensagens', params: { property: p.id } })
                }
              />
              <Chip
                label={p.is_featured ? 'Gerir destaque' : 'Destaque'}
                onPress={() =>
                  router.push({
                    pathname: '/painel/imoveis/[id]/destaque',
                    params: { id: p.id },
                  })
                }
              />
              <View style={row}>
                <Chip label={status(p) === 'draft' ? 'Continuar' : 'Editar'} onPress={edit} />
                <Chip
                  label="Contatos"
                  onPress={() =>
                    router.push({ pathname: '/painel/mensagens', params: { property: p.id } })
                  }
                />
                <Chip
                  label={p.is_featured ? 'Gerir destaque' : 'Destaque'}
                  onPress={() =>
                    router.push({
                      pathname: '/painel/imoveis/[id]/destaque',
                      params: { id: p.id },
                    })
                  }
                />
                {approved && p.is_published && (
                  <Chip
                    label="Ver anúncio"
                    onPress={() =>
                      router.push({ pathname: '/imoveis/[id]', params: { id: p.id } })
                    }
                  />
                )}
                {busy === null && approved && (
                  <Chip
                    label={p.is_published ? 'Ocultar' : 'Exibir'}
                    onPress={() => void change(p, false)}
                  />
                )}
                {busy === null && (
                  <Chip
                    label="Excluir"
                    onPress={() =>
                      Alert.alert(
                        'Excluir anúncio?',
                        p.title + ' e suas fotos serão removidos permanentemente.',
                        [
                          { text: 'Cancelar', style: 'cancel' },
                          {
                            text: 'Excluir',
                            style: 'destructive',
                            onPress: () => void change(p, true),
                          },
                        ],
                      )
                    }
                  />
                )}
                {busy === p.id && <Text>Atualizando…</Text>}
              </View>
            </View>
          );
        }}
      />
    </Screen>
  );
}
