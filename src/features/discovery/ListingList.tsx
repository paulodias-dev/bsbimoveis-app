import { Contact } from '@/features/commerce/Contact';
import { SavedSearch } from '@/features/commerce/SavedSearch';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Kit';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, FlatList, View, TextInput, Pressable } from 'react-native';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, typeScale } from '@/theme/tokens';
import { CompareLink } from './Actions';
import { Chip, FilterButton } from './Filters';
import { emptyFilters, uniqueProperties, sorts, purposes } from './model';
import { useListings, useSearch } from './queries';

export function ListingList({ favorites = false }: { favorites?: boolean }) {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const { filters, apply, bounds, setBounds } = useSearch();
  const [search, setSearch] = useState(filters.q);
  useEffect(() => setSearch(filters.q), [filters.q]);
  const submit = () => apply({ ...filters, q: search.trim() });
  const query = useListings(
    favorites ? 'favorites' : 'results',
    favorites ? emptyFilters : filters,
    favorites ? undefined : bounds,
  );
  const rows = uniqueProperties(query.data?.pages ?? []);
  const total = query.data?.pages[0]?.meta.total;
  if (favorites && !isAuthenticated)
    return (
      <Screen>
        {isBootstrapping ? (
          <StateView loading title="Validando sessão…" />
        ) : (
          <StateView
            title="Seus favoritos"
            description="Entre para acessar os imóveis salvos."
            actionLabel="Entrar na conta"
            onAction={() =>
              router.push({ pathname: '/entrar', params: { returnTo: '/favoritos' } })
            }
          />
        )}
      </Screen>
    );
  const summary = [
    filters.q,
    filters.neighborhood,
    filters.city,
    filters.state,
    filters.purpose && purposes[filters.purpose],
    sorts[filters.sort],
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Screen scroll={false} contentStyle={{ paddingBottom: 0, gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text
          style={{
            fontSize: typeScale.page,
            fontWeight: '700',
            color: colors.text,
            marginRight: 'auto',
          }}
        >
          {favorites ? 'Favoritos' : 'Imóveis'}
          {total != null ? ' (' + total + ')' : ''}
        </Text>
        {!favorites && (
          <>
            <FilterButton />
            <Chip label="Mapa" onPress={() => router.navigate('/ver-no-mapa')} />
          </>
        )}
      </View>
      {!favorites && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingLeft: 12,
            backgroundColor: colors.surfaceAlt,
            borderRadius: 14,
          }}
        >
          <Ionicons name="search-outline" size={20} color={colors.textMuted} />
          <TextInput
            accessibilityLabel="Buscar imóveis por cidade, bairro ou região"
            placeholder="Cidade, bairro ou região"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={submit}
            returnKeyType="search"
            maxLength={160}
            style={{
              flex: 1,
              minHeight: 46,
              fontSize: 14,
              fontFamily: 'Inter_400Regular',
              color: colors.text,
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pesquisar imóveis"
            onPress={submit}
            style={{
              minWidth: 44,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="arrow-forward" size={22} color={colors.brandDark} />
          </Pressable>
        </View>
      )}
      {!favorites && bounds && (
        <Chip label="Área do mapa · Remover" active onPress={() => setBounds()} />
      )}
      {!favorites && (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
          >
            {(['sale', 'rent', 'seasonal'] as const).map((k) => (
              <Chip
                key={k}
                active={filters.purpose === k}
                label={purposes[k]}
                onPress={() => {
                  apply({ ...filters, purpose: filters.purpose === k ? '' : k });
                  setBounds(bounds);
                }}
              />
            ))}
            <Chip
              label="2+ quartos"
              active={filters.bedrooms_min === '2'}
              onPress={() => {
                apply({ ...filters, bedrooms_min: filters.bedrooms_min === '2' ? '' : '2' });
                setBounds(bounds);
              }}
            />
            <Chip
              label="Mais recentes"
              active={filters.sort === 'newest'}
              onPress={() => {
                apply({ ...filters, sort: filters.sort === 'newest' ? 'relevance' : 'newest' });
                setBounds(bounds);
              }}
            />
          </ScrollView>
        </View>
      )}
      <CompareLink />
      <FlatList
        key={JSON.stringify(favorites ? null : [filters, bounds])}
        initialNumToRender={4}
        maxToRenderPerBatch={5}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        data={rows}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ gap: 19, paddingBottom: 28 }}
        refreshing={query.isRefetching}
        onRefresh={() => void query.refetch()}
        ListHeaderComponent={
          <>
            {query.isRefetchError && rows.length > 0 && (
              <Chip
                label="Dados antigos · Tentar atualizar"
                onPress={() => void query.refetch()}
              />
            )}
            {!favorites ? (
              <View
                style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
              >
                <Text style={{ flex: 1, color: colors.textMuted }}>{summary}</Text>
                <SavedSearch />
                {JSON.stringify(filters) !== JSON.stringify(emptyFilters) && (
                  <Chip label="Limpar" onPress={() => apply(emptyFilters)} />
                )}
              </View>
            ) : (
              <SavedSearch manage />
            )}
          </>
        }
        renderItem={({ item }) => (
          <>
            <PropertyCard
              property={item}
              onPress={() =>
                router.push({ pathname: '/imoveis/[id]', params: { id: item.id } })
              }
            />
            {favorites && (
              <Contact alertOnly advertiser={item.user_id} id={item.id} title={item.title} />
            )}
          </>
        )}
        ListEmptyComponent={
          query.isLoading ? (
            <StateView loading title="Carregando imóveis…" />
          ) : query.isError ? (
            <StateView
              title="Falha ao carregar"
              description={query.error.message}
              actionLabel="Tentar novamente"
              onAction={() => void query.refetch()}
            />
          ) : (
            <StateView
              title={favorites ? 'Nenhum favorito' : 'Nenhum imóvel encontrado'}
              actionLabel={favorites ? 'Buscar imóveis' : 'Limpar filtros'}
              onAction={() => (favorites ? router.navigate('/buscar') : apply(emptyFilters))}
            />
          )
        }
        ListFooterComponent={
          rows.length && query.hasNextPage ? (
            <Button
              label={query.isFetchNextPageError ? 'Tentar carregar mais' : 'Carregar mais'}
              variant="secondary"
              loading={query.isFetchingNextPage}
              disabled={query.isFetching}
              onPress={() => void query.fetchNextPage()}
            />
          ) : undefined
        }
      />
    </Screen>
  );
}
