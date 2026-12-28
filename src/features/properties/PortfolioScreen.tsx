import { Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Row, Sheet } from '@/components/ui/Kit';
import { useLeads } from '@/features/commerce/queries';
import { propertyPrice } from '@/utils/format';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Alert, FlatList, ScrollView, View } from 'react-native';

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
import { colors, typeScale } from '@/theme/tokens';
import type { Property } from '@/types/api';
import { getErrorMessage } from '@/utils/format';

const row = { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 } as const;
export function Portfolio() {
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

  const leads = useLeads();
  const unread = leads.data?.filter((l) => !l.read_at).length;
  const [id, select] = useState<number>();
  const chosen = properties.find((p) => p.id === id);
  const [search, setSearch] = useState(false);
  function edit(p: Property) {
    select(undefined);
    router.push({ pathname: '/painel/imoveis/[id]/editar', params: { id: p.id } });
  }
  return (
    <Screen scroll={false} contentStyle={{ gap: 10, paddingBottom: 0 }}>
      <View style={row}>
        <Text
          accessibilityRole="header"
          style={{ fontWeight: '700', fontSize: typeScale.page, letterSpacing: -0.3, flex: 1 }}
        >
          Meus anúncios
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pesquisar anúncios"
          style={{ padding: 10 }}
          onPress={() => {
            setSearch(!search);
            setQuery('');
          }}
        >
          <Ionicons name={search ? 'close' : 'search'} size={24} color={colors.text} />
        </Pressable>
      </View>
      {search && (
        <TextField
          autoFocus
          label="Buscar na carteira"
          placeholder="Código, título, bairro ou cidade"
          value={query}
          onChangeText={setQuery}
        />
      )}
      {error && <Chip label={error + ' Repetir'} onPress={() => void hydrate(true)} />}
      <FlatList
        data={items}
        refreshing={isLoading}
        onRefresh={() => void Promise.all([hydrate(true), leads.refetch()])}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Button
              label="Novo anúncio"
              icon={<Ionicons name="add" size={23} color="white" />}
              onPress={() => router.push('/painel/imoveis/novo')}
            />
            <Row
              tone="accent"
              icon="chatbubbles-outline"
              label={
                unread
                  ? unread === 1
                    ? '1 contato novo'
                    : unread + ' contatos novos'
                  : 'Mensagens e contatos'
              }
              onPress={() => router.push('/painel/mensagens')}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 18 }}
            >
              {(
                [
                  'all',
                  'approved',
                  'draft',
                  'pending_review',
                  'rejected',
                  'paused',
                  'hidden',
                ] as const
              ).map((k) => {
                const n =
                  k === 'all'
                    ? properties.length
                    : properties.filter((p) => status(p) === k).length;
                if (!n && k !== 'all' && filter !== k) return null;
                const active = k === filter;
                return (
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    key={k}
                    onPress={() => setFilter(k)}
                    style={{
                      paddingVertical: 13,
                      borderBottomWidth: 2,
                      borderColor: active ? colors.brand : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontWeight: '700',
                        color: active ? colors.brand : colors.textMuted,
                      }}
                    >
                      {k === 'all'
                        ? 'Todos'
                        : k === 'approved'
                          ? 'Ativos'
                          : k === 'draft'
                            ? 'Rascunhos'
                            : labels[k]}{' '}
                      {n}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <StateView
            loading={isLoading}
            title={
              isLoading
                ? 'Carregando anúncios…'
                : error
                  ? 'Carteira indisponível'
                  : properties.length
                    ? 'Nenhum resultado'
                    : 'Seu primeiro imóvel começa aqui'
            }
            description={
              properties.length
                ? 'Ajuste a busca ou o status.'
                : 'Toque em Novo anúncio para começar.'
            }
          />
        }
        renderItem={({ item: p }) => {
          const st = status(p),
            url = p.cover_photo?.url ?? p.photos?.[0]?.url;
          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 16,
                borderTopWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Editar ' + p.title}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                onPress={() => edit(p)}
              >
                {url ? (
                  <Image
                    source={{ uri: url }}
                    style={{ width: '31%', height: 94, borderRadius: 14 }}
                  />
                ) : (
                  <View
                    style={{
                      width: '31%',
                      height: 94,
                      borderRadius: 14,
                      backgroundColor: colors.surfaceAlt,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Ionicons name="image-outline" size={26} color={colors.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 5 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color:
                        st === 'rejected'
                          ? colors.danger
                          : st === 'approved'
                            ? colors.brand
                            : colors.textMuted,
                    }}
                  >
                    {labels[st]}
                    {p.is_featured ? ' · Destaque' : ''}
                  </Text>
                  <Text numberOfLines={2} style={{ fontSize: 16, fontWeight: '700' }}>
                    {p.title || 'Imóvel #' + p.id}
                  </Text>
                  <Text style={{ color: st === 'draft' ? colors.brand : colors.text }}>
                    {st === 'draft' ? 'Continuar edição' : propertyPrice(p)}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {p.views_count} visitas · {p.favorites_count} favoritos
                  </Text>
                  {st === 'rejected' && (
                    <Text style={{ color: colors.danger }}>
                      {p.publication_rejection_reason || 'Revise o anúncio'}
                    </Text>
                  )}
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Opções de ' + p.title}
                disabled={busy !== null}
                onPress={() => select(p.id)}
                style={{ padding: 10 }}
              >
                <Ionicons
                  name={busy === p.id ? 'time-outline' : 'ellipsis-horizontal'}
                  size={24}
                  color={colors.text}
                />
              </Pressable>
            </View>
          );
        }}
        ListFooterComponent={
          <>
            <Row
              icon="analytics-outline"
              label="Ver desempenho"
              onPress={() => router.push('/painel/desempenho')}
            />
            <Row
              icon="grid-outline"
              label="Visão geral e limites"
              onPress={() => router.push('/painel')}
            />
          </>
        }
      />
      {chosen && (
        <Sheet title={'#' + chosen.id + ' · ' + chosen.title} close={() => select(undefined)}>
          <Row
            icon="pencil-outline"
            label={status(chosen) === 'draft' ? 'Continuar edição' : 'Editar anúncio'}
            onPress={() => edit(chosen)}
          />
          <Row
            icon="chatbubble-outline"
            label="Contatos"
            onPress={() => {
              select(undefined);
              router.push({ pathname: '/painel/mensagens', params: { property: chosen.id } });
            }}
          />
          <Row
            icon="star-outline"
            label={chosen.is_featured ? 'Gerir destaque' : 'Destaque'}
            onPress={() => {
              select(undefined);
              router.push({
                pathname: '/painel/imoveis/[id]/destaque',
                params: { id: chosen.id },
              });
            }}
          />
          {status(chosen) === 'approved' && (
            <Row
              icon="open-outline"
              label="Ver anúncio"
              onPress={() => {
                select(undefined);
                router.push({ pathname: '/imoveis/[id]', params: { id: chosen.id } });
              }}
            />
          )}
          {chosen.publication_status === 'approved' && (
            <Row
              icon="eye-outline"
              label={chosen.is_published ? 'Ocultar' : 'Exibir'}
              onPress={() => {
                select(undefined);
                void change(chosen, false);
              }}
            />
          )}
          <Row
            icon="trash-outline"
            label="Excluir"
            tone="danger"
            onPress={() =>
              Alert.alert(
                'Excluir anúncio?',
                chosen.title + ' e suas fotos serão removidos permanentemente.',
                [
                  { text: 'Cancelar' },
                  {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: () => {
                      select(undefined);
                      void change(chosen, true);
                    },
                  },
                ],
              )
            }
          />
        </Sheet>
      )}
    </Screen>
  );
}
