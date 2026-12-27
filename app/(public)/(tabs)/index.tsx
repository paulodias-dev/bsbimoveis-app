import { SavedSearch } from '@/features/commerce/SavedSearch';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, RefreshControl } from 'react-native';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { TextField } from '@/components/ui/TextField';
import { getPropertyCategories } from '@/features/properties/propertyService';
import { apiClient } from '@/services/apiClient';
import { colors } from '@/theme/tokens';
import type { Property, CollectionResponse } from '@/types/api';
import { propertyPrice } from '@/utils/format';
import { CompareLink } from '@/features/discovery/Actions';
import { Chip } from '@/features/discovery/Filters';
import { emptyFilters, purposes, type Filters } from '@/features/discovery/model';
import { useListings, useSearch } from '@/features/discovery/queries';

type Highlight = Pick<
  Property,
  | 'title'
  | 'id'
  | 'cover_photo'
  | 'purpose'
  | 'price_sale'
  | 'price_rent'
  | 'price_seasonal_daily'
>;
const heading = { fontSize: 21, fontWeight: '900', color: colors.text } as const;
export default function HomeScreen() {
  const [city, setCity] = useState('');
  const [purpose, setPurpose] = useState<Filters['purpose']>('');
  const apply = useSearch((s) => s.apply);
  const recent = useListings('recent', { ...emptyFilters, sort: 'newest' });
  const categories = useQuery({ queryKey: ['categories'], queryFn: getPropertyCategories });
  const highlights = useQuery({
    queryKey: ['featured'],
    queryFn: ({ signal }) =>
      apiClient.get<CollectionResponse<Highlight>>('/properties/featured?limit=5', {
        auth: false,
        signal,
      }),
  });
  function open(category_id = '', map = false) {
    apply({ ...emptyFilters, city: city.trim(), purpose, category_id });
    router.navigate(map ? '/ver-no-mapa' : '/buscar');
  }
  const details = (id: number) => router.push({ pathname: '/imoveis/[id]', params: { id } });
  return (
    <Screen
      scrollProps={{
        refreshControl: (
          <RefreshControl
            refreshing={
              recent.isRefetching || categories.isRefetching || highlights.isRefetching
            }
            onRefresh={() => {
              void recent.refetch();
              void categories.refetch();
              void highlights.refetch();
            }}
          />
        ),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Image
          source={require('../../../assets/splash.png')}
          style={{ width: 56, height: 56 }}
          accessible={false}
        />
        <View style={{ flex: 1 }}>
          <Text
            accessibilityRole="header"
            style={{ ...heading, fontSize: 25, color: '#182741' }}
          >
            BSB Imóveis
          </Text>
          <Text style={{ color: colors.textMuted }}>Encontre seu imóvel em todo o Brasil</Text>
        </View>
      </View>
      <SavedSearch manage />
      <View style={{ padding: 16, borderRadius: 22, gap: 14, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {(Object.keys(purposes) as (keyof typeof purposes)[]).map((k) => (
            <Chip
              key={k}
              active={purpose === k}
              label={purposes[k]}
              onPress={() => setPurpose(purpose === k ? '' : k)}
            />
          ))}
        </View>
        <TextField
          label="Cidade"
          placeholder="Todas as cidades"
          value={city}
          maxLength={120}
          onChangeText={setCity}
          returnKeyType="search"
          onSubmitEditing={() => open()}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button style={{ flex: 1 }} label="Buscar" onPress={() => open()} />
          <Button label="Ver mapa" variant="secondary" onPress={() => open('', true)} />
        </View>
      </View>
      <CompareLink />
      {categories.isError ? (
        <Chip label="Recarregar categorias" onPress={() => void categories.refetch()} />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {categories.data?.data.map((c) => (
            <Chip key={c.id} label={c.name} onPress={() => open(String(c.id))} />
          ))}
        </ScrollView>
      )}
      {highlights.isError && (
        <Chip label="Recarregar destaques" onPress={() => void highlights.refetch()} />
      )}
      {!!highlights.data?.data.length && (
        <>
          <Text style={heading}>Em destaque</Text>
          <ScrollView
            horizontal
            contentContainerStyle={{ gap: 12 }}
            showsHorizontalScrollIndicator={false}
          >
            {highlights.data.data.map((p) => (
              <Pressable
                accessibilityRole="button"
                key={p.id}
                onPress={() => details(p.id)}
                style={{
                  width: 246,
                  backgroundColor: colors.mapMarker,
                  borderRadius: 18,
                  overflow: 'hidden',
                }}
              >
                {p.cover_photo?.url && (
                  <Image source={{ uri: p.cover_photo.url }} style={{ height: 134 }} />
                )}
                <View style={{ padding: 12, gap: 5 }}>
                  <Text style={{ fontWeight: '800', color: 'white' }}>{propertyPrice(p)}</Text>
                  <Text style={{ color: 'white' }} numberOfLines={2}>
                    {p.title}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
      <Text style={heading}>Imóveis recentes</Text>
      {recent.isLoading ? (
        <StateView loading title="Carregando imóveis…" />
      ) : recent.isError ? (
        <StateView
          title="Falha ao carregar imóveis"
          actionLabel="Tentar novamente"
          onAction={() => void recent.refetch()}
        />
      ) : recent.data?.pages[0]?.data.length ? (
        recent.data.pages[0].data.map((p) => (
          <PropertyCard key={p.id} property={p} onPress={() => details(p.id)} />
        ))
      ) : (
        <StateView title="Nenhum anúncio disponível" />
      )}
      <Button
        label="Ver todos os imóveis"
        variant="secondary"
        onPress={() => {
          apply(emptyFilters);
          router.navigate('/buscar');
        }}
      />
    </Screen>
  );
}
