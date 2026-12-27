import { SavedSearch } from '@/features/commerce/SavedSearch';
import { router } from 'expo-router';
import { FlatList, Text, View } from 'react-native';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors } from '@/theme/tokens';
import { CompareLink } from './Actions';
import { Chip, FilterButton } from './Filters';
import { emptyFilters, uniqueProperties, sorts, purposes } from './model';
import { useListings, useSearch } from './queries';

export function ListingList({
  favorites = false,
  panel = false,
}: {
  favorites?: boolean;
  panel?: boolean;
}) {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const { filters, apply, bounds, setBounds } = useSearch();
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
            onAction={() => router.push('/entrar')}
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
          style={{ fontSize: 21, fontWeight: '900', color: colors.text, marginRight: 'auto' }}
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
      {!favorites && bounds && (
        <Chip label="Área do mapa · Remover" active onPress={() => setBounds()} />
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
        contentContainerStyle={{ gap: 14, paddingBottom: 28 }}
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ flex: 1, color: colors.textMuted }}>{summary}</Text>
                <SavedSearch />
                {JSON.stringify(filters) !== JSON.stringify(emptyFilters) && (
                  <Chip label="Limpar" onPress={() => apply(emptyFilters)} />
                )}
              </View>
            ) : panel && rows.length ? (
              <Text style={{ color: colors.textMuted }}>
                Dos {rows.length} carregados,{' '}
                {rows.filter((p) => p.cover_photo || p.photos?.length).length} com fotos ·{' '}
                {rows.reduce((n, p) => n + Number(p.views_count ?? 0), 0)} visualizações ·{' '}
                {
                  rows.filter((p) => p.is_published || p.publication_status === 'approved')
                    .length
                }{' '}
                disponíveis
              </Text>
            ) : (
              <SavedSearch manage />
            )}
          </>
        }
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            onPress={() => router.push({ pathname: '/imoveis/[id]', params: { id: item.id } })}
          />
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
