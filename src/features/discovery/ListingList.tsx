import { PropertyGridCard } from '@/components/properties/PropertyGridCard';
import { useResultView } from './viewPreference';
import { gridLayout } from './viewLayout';
import { ViewSwitch } from './ViewSwitch';
import { useState } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { FlatList, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Text, Skeleton } from '@/components/ui/Kit';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useAuth } from '@/features/auth/AuthProvider';
import { Contact } from '@/features/commerce/Contact';
import { SavedSearch } from '@/features/commerce/SavedSearch';
import { getPropertyCategories, getAmenities } from '@/features/properties/propertyService';
import { colors, typeScale } from '@/theme/tokens';
import { CompareLink } from './Actions';
import { Chip, FilterButton, SortButton } from './Filters';
import { emptyFilters, uniqueProperties, purposes, type Filters, type Viewport } from './model';
import { useListings, useSearch } from './queries';
import { SearchSheet } from './SearchSheet';
import { filterTags, hasRestrictions } from './searchUi';
import { useTabSurface } from '@/navigation/TabSurface';

export function ListingList({ favorites = false }: { favorites?: boolean }) {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const { filters, apply, bounds } = useSearch();
  const [searchOpen, setSearchOpen] = useState(false);
  const mode = useResultView((s) => s.mode);
  const tabSurface = useTabSurface();
  const tabBarReserve = tabSurface?.reserve ?? 0;
  const { width } = useWindowDimensions();
  const layout = gridLayout(width);
  const grid = !favorites && mode === 'grid';
  const columns = grid ? layout.columns : 1;
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: getPropertyCategories,
    enabled: !favorites,
    staleTime: 300000,
  });
  const amenities = useQuery({
    queryKey: ['amenities'],
    queryFn: getAmenities,
    enabled: !favorites && filters.amenity_ids.length > 0,
    staleTime: 300000,
  });
  const query = useListings(
    favorites ? 'favorites' : 'results',
    favorites ? emptyFilters : filters,
    favorites ? undefined : bounds,
  );
  const rows = uniqueProperties(query.data?.pages ?? []);
  const total = query.data?.pages[0]?.meta.total;
  const tags = filterTags(
    filters,
    bounds,
    categories.data?.data.find((c) => String(c.id) === filters.category_id)?.name,
    Object.fromEntries((amenities.data?.data ?? []).map((a) => [a.id, a.name])),
  );
  const run = (f: Filters, b?: Viewport) => apply(f, b);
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
              router.push({
                pathname: '/entrar',
                params: { returnTo: '/favoritos' },
              })
            }
          />
        )}
      </Screen>
    );
  const location = [filters.q, filters.neighborhood, filters.city, filters.state]
    .filter(Boolean)
    .join(', ');
  return (
    <Screen
      scroll={false}
      underlayTabBar
      contentStyle={{ paddingBottom: 0, paddingHorizontal: 12, gap: 0 }}
    >
      <FlatList
        key={JSON.stringify(favorites ? ['favorites'] : [filters, bounds, grid, columns])}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: layout.gap, alignItems: 'stretch' } : undefined}
        data={rows}
        keyExtractor={(p) => String(p.id)}
        initialNumToRender={4}
        maxToRenderPerBatch={5}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 16, paddingBottom: 20 + tabBarReserve }}
        refreshing={query.isRefetching}
        onRefresh={() => void query.refetch()}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Text
              accessibilityRole="header"
              style={{ fontSize: typeScale.page, fontWeight: '700' }}
            >
              {favorites ? 'Favoritos' : 'Buscar imóveis'}
            </Text>
            {!favorites && (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Abrir pesquisa"
                  onPress={() => setSearchOpen(true)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: 16,
                    paddingHorizontal: 12,
                    minHeight: 50,
                  }}
                >
                  <Ionicons name="search-outline" size={21} color={colors.brandDark} />
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      color: location ? colors.text : colors.textMuted,
                      fontSize: 15,
                    }}
                  >
                    {location || 'Cidade, bairro ou palavra-chave'}
                  </Text>
                  <Ionicons name="chevron-down" size={17} color={colors.textMuted} />
                </Pressable>
                <View
                  style={{
                    flexDirection: 'row',
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: 14,
                    padding: 3,
                    gap: 3,
                  }}
                >
                  {(['sale', 'rent', 'seasonal'] as const).map((k) => (
                    <Pressable
                      key={k}
                      accessibilityRole="button"
                      accessibilityState={{ selected: filters.purpose === k }}
                      onPress={() =>
                        run(
                          {
                            ...filters,
                            purpose: filters.purpose === k ? '' : k,
                          },
                          bounds,
                        )
                      }
                      style={{
                        flex: 1,
                        minHeight: 40,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 11,
                        backgroundColor: filters.purpose === k ? colors.brand : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: filters.purpose === k ? 'white' : colors.text,
                        }}
                      >
                        {purposes[k]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                  keyboardShouldPersistTaps="handled"
                >
                  <FilterButton section="category" label="Tipo de imóvel" />
                  <FilterButton section="price" label="Preço" />
                  <FilterButton section="rooms" label="Quartos e vagas" />
                  <FilterButton />
                </ScrollView>
                {!!tags.length && (
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {tags.map((tag) => (
                        <Pressable
                          key={tag.key}
                          accessibilityRole="button"
                          accessibilityLabel={'Remover ' + tag.label}
                          onPress={() =>
                            tag.key === 'bounds'
                              ? run(filters)
                              : run(
                                  { ...filters, ...tag.remove },
                                  tag.key === 'location' ? undefined : bounds,
                                )
                          }
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            backgroundColor: colors.brandSoft,
                            borderRadius: 20,
                            paddingHorizontal: 10,
                            minHeight: 34,
                            maxWidth: '100%',
                          }}
                        >
                          <Text
                            numberOfLines={1}
                            style={{
                              flexShrink: 1,
                              color: colors.brandDark,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            {tag.label}
                          </Text>
                          <Ionicons name="close" size={15} color={colors.brandDark} />
                        </Pressable>
                      ))}
                    </View>
                    {hasRestrictions(filters, bounds) && (
                      <Pressable
                        onPress={() => run({ ...emptyFilters, sort: filters.sort })}
                        style={{ alignSelf: 'flex-start', paddingVertical: 4 }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            color: colors.brandDark,
                            fontWeight: '600',
                          }}
                        >
                          Limpar todos os filtros
                        </Text>
                      </Pressable>
                    )}
                  </View>
                )}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderTopWidth: 1,
                    borderColor: colors.border,
                    paddingTop: 6,
                  }}
                >
                  <Text
                    accessibilityLiveRegion="polite"
                    style={{ flex: 1, fontSize: 16, fontWeight: '700' }}
                  >
                    {total != null
                      ? total.toLocaleString('pt-BR') + ' ' + (total === 1 ? 'imóvel' : 'imóveis')
                      : query.isLoading
                        ? 'Buscando…'
                        : 'Resultados'}
                  </Text>
                  <SortButton />
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <ViewSwitch mode="list" />
                  <SavedSearch />
                </View>
              </>
            )}
            {favorites && <SavedSearch manage />}
            {query.isRefetchError && rows.length > 0 && (
              <Chip label="Atualizar resultados" onPress={() => void query.refetch()} />
            )}
            <CompareLink />
          </View>
        }
        renderItem={({ item }) => (
          <View style={grid ? { width: layout.cardWidth, alignSelf: 'stretch' } : { gap: 8 }}>
            {grid ? (
              <PropertyGridCard
                property={item}
                onPress={() =>
                  router.push({
                    pathname: '/imoveis/[id]',
                    params: { id: item.id },
                  })
                }
              />
            ) : (
              <PropertyCard
                property={item}
                onPress={() =>
                  router.push({
                    pathname: '/imoveis/[id]',
                    params: { id: item.id },
                  })
                }
              />
            )}
            {favorites && (
              <Contact alertOnly advertiser={item.user_id} id={item.id} title={item.title} />
            )}
          </View>
        )}
        ListEmptyComponent={
          query.isLoading ? (
            <View style={{ gap: 16 }}>
              <Skeleton />
              <Skeleton />
            </View>
          ) : query.isError ? (
            <StateView
              title="Não foi possível carregar"
              description="Confira sua conexão e tente novamente."
              actionLabel="Tentar novamente"
              onAction={() => void query.refetch()}
            />
          ) : (
            <StateView
              title={favorites ? 'Nenhum favorito' : 'Nenhum imóvel encontrado'}
              description={
                favorites
                  ? 'Salve imóveis para encontrá-los aqui.'
                  : 'Experimente ampliar a localização ou remover algum filtro.'
              }
              actionLabel={favorites ? 'Buscar imóveis' : 'Limpar filtros'}
              onAction={() =>
                favorites
                  ? router.navigate('/buscar')
                  : run({ ...emptyFilters, sort: filters.sort })
              }
            />
          )
        }
        ListFooterComponent={
          rows.length > 0 && query.hasNextPage ? (
            <Button
              label={query.isFetchNextPageError ? 'Tentar novamente' : 'Carregar mais'}
              variant="secondary"
              loading={query.isFetchingNextPage}
              onPress={() => void query.fetchNextPage()}
            />
          ) : undefined
        }
      />
      {!favorites && (
        <SearchSheet
          visible={searchOpen}
          close={() => setSearchOpen(false)}
          run={run}
          filters={filters}
          bounds={bounds}
        />
      )}
    </Screen>
  );
}
