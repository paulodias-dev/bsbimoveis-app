import * as Location from 'expo-location';
import { useIsFocused } from 'expo-router/react-navigation';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, useRef } from 'react';
import { View, TextInput, Pressable, RefreshControl, ScrollView, FlatList } from 'react-native';
import { Brand, Row, Skeleton, Text } from '@/components/ui/Kit';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { SavedSearch } from '@/features/commerce/SavedSearch';
import { CompareLink } from '@/features/discovery/Actions';
import { Chip } from '@/features/discovery/Filters';
import { emptyFilters, purposes, type Filters } from '@/features/discovery/model';
import { useListings, useScope, useSearch } from '@/features/discovery/queries';
import { getPropertyCategories } from '@/features/properties/propertyService';
import { apiClient } from '@/services/apiClient';
import { colors, typeScale } from '@/theme/tokens';
import type { CollectionResponse, Property } from '@/types/api';

const heading = {
  fontSize: typeScale.section,
  fontWeight: '800',
  letterSpacing: -0.7,
} as const;
const openProperty = (id: number) => router.push({ pathname: '/imoveis/[id]', params: { id } });
function Highlight({ item }: { item: Property }) {
  const owner = useScope();
  // O recurso de destaques é público. Só consultar o estado privado quando houver sessão.
  const query = useQuery({
    queryKey: ['discovery', owner, 'detail', item.id],
    enabled: !!owner,
    queryFn: ({ signal }) =>
      apiClient.get<{ data: Property }>('/properties/' + item.id, { signal }),
  });
  return (
    <PropertyCard
      property={query.data?.data ?? item}
      discovery={!owner || !!query.data}
      onPress={() => openProperty(item.id)}
      compact
    />
  );
}
export default function Explore() {
  const [q, setQ] = useState(''),
    [purpose, setPurpose] = useState<Filters['purpose']>('sale');
  const [width, measure] = useState(0);
  const { apply, filters, bounds, setBounds } = useSearch();
  const [locating, busy] = useState(false);
  const [warning, warn] = useState('');
  const focused = useIsFocused();
  const active = useRef(focused);
  active.current = focused;
  async function nearby() {
    if (locating) return;
    busy(true);
    warn('');
    try {
      if (!(await Location.requestForegroundPermissionsAsync()).granted) {
        warn('Localização desativada. Busque pela cidade ou pelo bairro.');
        return;
      }
      const {
        coords: { latitude, longitude },
      } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (!active.current) return;
      apply({ ...emptyFilters, purpose });
      setBounds({ latitude, longitude, latitudeDelta: 0.08, longitudeDelta: 0.08 });
      router.navigate('/buscar');
    } catch {
      warn('Localização indisponível. Busque pela cidade ou pelo bairro.');
    } finally {
      busy(false);
    }
  }
  const recent = useListings('recent', { ...emptyFilters, purpose, sort: 'newest' });
  const categories = useQuery({ queryKey: ['categories'], queryFn: getPropertyCategories });
  const featured = useQuery({
    queryKey: ['featured', purpose],
    queryFn: ({ signal }) =>
      apiClient.get<CollectionResponse<Property>>(
        '/properties/featured?limit=5&purpose=' + purpose,
        { signal, auth: false },
      ),
  });
  function open(category_id = '', map = false) {
    apply({ ...emptyFilters, purpose, q: q.trim(), category_id });
    router.navigate(map ? '/ver-no-mapa' : '/buscar');
  }
  const highlights = (featured.data?.data ?? []).filter((p) => p.purpose === purpose);
  return (
    <Screen
      contentStyle={{ gap: 18, paddingTop: 10 }}
      scrollProps={{
        refreshControl: (
          <RefreshControl
            refreshing={featured.isRefetching || recent.isRefetching}
            onRefresh={() =>
              void Promise.all([featured.refetch(), recent.refetch(), categories.refetch()])
            }
          />
        ),
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        <Brand />
        <Pressable
          accessibilityRole="button"
          style={{ paddingVertical: 12 }}
          onPress={() => router.push('/painel/imoveis/novo')}
        >
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.brand }}>
            + Anunciar
          </Text>
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surfaceAlt,
          borderRadius: 14,
          paddingLeft: 14,
          gap: 10,
        }}
      >
        <Ionicons name="search" size={21} color={colors.text} />
        <TextInput
          accessibilityLabel="Cidade, bairro ou região"
          placeholder="Cidade, bairro ou região"
          placeholderTextColor={colors.textMuted}
          maxLength={160}
          value={q}
          onChangeText={setQ}
          returnKeyType="search"
          onSubmitEditing={() => open()}
          style={{
            flex: 1,
            fontFamily: 'Inter_400Regular',
            fontSize: 15,
            color: colors.text,
            minHeight: 52,
          }}
        />
        <Pressable
          accessibilityLabel="Buscar imóveis"
          accessibilityRole="button"
          style={{ padding: 13 }}
          onPress={() => open()}
        >
          <Ionicons name="arrow-forward" size={22} color={colors.brand} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border }}>
        {(Object.keys(purposes) as (keyof typeof purposes)[]).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: k === purpose }}
            onPress={() => setPurpose(k)}
            style={{
              flex: 1,
              paddingVertical: 13,
              alignItems: 'center',
              borderBottomWidth: 3,
              borderColor: k === purpose ? colors.brand : 'transparent',
            }}
          >
            <Text
              style={{
                fontWeight: '700',
                fontSize: 15,
                color: k === purpose ? colors.brand : colors.text,
              }}
            >
              {purposes[k]}
            </Text>
          </Pressable>
        ))}
      </View>
      <CompareLink />
      {featured.isLoading ? (
        <Skeleton />
      ) : featured.isError ? (
        <Chip label="Recarregar destaques" onPress={() => void featured.refetch()} />
      ) : (
        highlights.length > 0 && (
          <View style={{ gap: 14 }} onLayout={(e) => measure(e.nativeEvent.layout.width)}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={heading}>Em destaque</Text>
              <Pressable accessibilityRole="button" hitSlop={10} onPress={() => open('', true)}>
                <Text style={{ fontWeight: '600', color: colors.brand }}>Ver mapa</Text>
              </Pressable>
            </View>
            {width > 0 && (
              <FlatList
                key={purpose + width}
                horizontal
                pagingEnabled
                data={highlights}
                initialNumToRender={1}
                windowSize={3}
                showsHorizontalScrollIndicator={false}
                keyExtractor={(p) => String(p.id)}
                renderItem={({ item }) => (
                  <View style={{ width }}>
                    <Highlight item={item} />
                  </View>
                )}
              />
            )}
          </View>
        )
      )}
      {!highlights.length && (
        <Row icon="map-outline" label="Ver no mapa" onPress={() => open('', true)} />
      )}
      <Row
        icon="locate-outline"
        label={locating ? 'Buscando sua localização…' : 'Imóveis perto de mim'}
        onPress={nearby}
      />
      {!!warning && <Text accessibilityRole="alert">{warning}</Text>}
      {(bounds || JSON.stringify(filters) !== JSON.stringify(emptyFilters)) && (
        <Row
          icon="time-outline"
          label="Continuar última busca"
          caption={
            [filters.q, filters.city, filters.neighborhood, bounds ? 'Área do mapa' : '']
              .filter(Boolean)
              .join(' · ') || 'Ver resultados'
          }
          onPress={() => router.navigate('/buscar')}
        />
      )}
      <Row
        icon="heart-outline"
        label="Meus favoritos"
        onPress={() => router.navigate('/favoritos')}
      />
      <SavedSearch manage />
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
      <Text style={heading}>Imóveis recentes</Text>
      {recent.isLoading ? (
        <Skeleton />
      ) : recent.isError ? (
        <StateView
          title="Falha ao carregar imóveis"
          actionLabel="Tentar novamente"
          onAction={() => void recent.refetch()}
        />
      ) : recent.data?.pages[0]?.data.length ? (
        recent.data.pages[0].data.map((p) => (
          <PropertyCard property={p} key={p.id} onPress={() => openProperty(p.id)} />
        ))
      ) : (
        <StateView title="Nenhum anúncio disponível" />
      )}
      <Button label="Ver resultados e filtros" onPress={() => open()} />
    </Screen>
  );
}
