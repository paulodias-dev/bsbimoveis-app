import { Platform } from 'react-native';
import { env } from '@/config/env';
import { isRunningInExpoGo } from 'expo';
import { StateView } from '@/components/ui/StateView';
import { useEffect, useRef, useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { ActivityIndicator, FlatList, Image, Pressable, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Actions, CompareLink } from '@/features/discovery/Actions';
import { Chip, FilterButton } from '@/features/discovery/Filters';
import { groups, point, uniqueProperties, type Filters } from '@/features/discovery/model';
import { useListings, useSearch } from '@/features/discovery/queries';
import { colors } from '@/theme/tokens';
import { propertyPrice, propertyLocation } from '@/utils/format';

const brasil: Region = { latitude: -14, longitude: -52, latitudeDelta: 47, longitudeDelta: 47 };
function MapResults({ filters }: { filters: Filters }) {
  const ref = useRef<MapView>(null);
  const { bounds, setBounds } = useSearch();
  const [region, setRegion] = useState(bounds ?? brasil);
  const [selected, setSelected] = useState<number[]>([]);
  const [locating, setLocating] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [error, setError] = useState('');
  const query = useListings('map', filters, bounds);
  const properties = uniqueProperties(query.data?.pages ?? []).filter((p) => point(p));
  const clusters = groups(properties, region);
  const total = query.data?.pages[0]?.meta.total;
  const initialFit = useRef(false);
  useEffect(() => {
    if (!bounds) initialFit.current = false;
    setSelected([]);
  }, [bounds]);
  const [ready, setReady] = useState(false);
  function fit() {
    const coords = properties.flatMap((p) => point(p) ?? []);
    if (!coords.length || !ref.current) return;
    const first = coords[0]!;
    if (coords.every((c) => c.latitude === first.latitude && c.longitude === first.longitude)) {
      ref.current.animateToRegion({ ...first, latitudeDelta: 0.07, longitudeDelta: 0.07 });
    } else
      ref.current.fitToCoordinates(coords, {
        edgePadding: { top: 60, bottom: 55, left: 45, right: 45 },
        animated: true,
      });
  }
  useEffect(() => {
    if (ready && !bounds && !initialFit.current && properties.length) {
      initialFit.current = true;
      fit();
    }
  });
  function search(next: Region) {
    setSelected([]);
    setBounds({
      latitude: next.latitude,
      longitude: next.longitude,
      latitudeDelta: next.latitudeDelta,
      longitudeDelta: next.longitudeDelta,
    });
    setError('');
  }
  async function locate() {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      setAllowed(permission.granted);
      if (!permission.granted) {
        setError('Localização desativada. Mova o mapa e busque na área desejada.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const next = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
      ref.current?.animateToRegion(next);
      search(next);
    } catch {
      setError('Não foi possível obter sua localização.');
    } finally {
      setLocating(false);
    }
  }
  return (
    <Screen scroll={false} contentStyle={{ gap: 8, padding: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <FilterButton />
        <Chip label="Lista" onPress={() => router.navigate('/buscar')} />
        <Chip
          label={locating ? 'Localizando…' : 'Perto de mim'}
          onPress={() => {
            if (!locating) void locate();
          }}
        />
      </View>
      <CompareLink />
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <View
        style={{
          flex: 1,
          borderRadius: 18,
          overflow: 'hidden',
          backgroundColor: colors.surfaceAlt,
        }}
      >
        <MapView
          style={{ flex: 1 }}
          ref={ref}
          initialRegion={bounds ?? brasil}
          showsUserLocation={allowed}
          showsMyLocationButton={false}
          onMapReady={() => setReady(true)}
          onRegionChangeComplete={setRegion}
          onPress={(e) => {
            if (e.nativeEvent.action !== 'marker-press') setSelected([]);
          }}
        >
          {clusters.map(({ items, coordinate }) => {
            const first = items[0]!;
            return (
              <Marker
                key={first.id + '-' + items.length}
                coordinate={coordinate}
                stopPropagation
                onPress={() => setSelected(items.map((p) => p.id))}
              >
                <View
                  style={{
                    backgroundColor: selected.includes(first.id)
                      ? colors.brand
                      : colors.mapMarker,
                    paddingHorizontal: 9,
                    paddingVertical: 6,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: 'white',
                  }}
                >
                  <Text style={{ color: 'white', fontSize: 12, fontWeight: '800' }}>
                    {items.length > 1 ? items.length + ' imóveis' : propertyPrice(first)}
                  </Text>
                </View>
              </Marker>
            );
          })}
        </MapView>
        <View style={{ position: 'absolute', top: 10, alignSelf: 'center' }}>
          <Chip label="Buscar nesta área" onPress={() => search(region)} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        {query.isFetching && <ActivityIndicator color={colors.brand} />}
        <Text style={{ flex: 1, color: colors.textMuted }}>
          {query.isError
            ? 'Falha ao carregar o mapa'
            : query.isLoading
              ? 'Buscando…'
              : total === 0
                ? 'Nenhum anúncio encontrado'
                : properties.length + ' no mapa de ' + total + ' resultados'}
        </Text>
        {query.isError ? (
          <Chip
            label="Tentar novamente"
            onPress={() =>
              void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch())
            }
          />
        ) : query.hasNextPage && !query.isFetching ? (
          <Chip label="Mais" onPress={() => void query.fetchNextPage()} />
        ) : null}
        {bounds ? (
          <Chip
            label="Todas as áreas"
            onPress={() => {
              initialFit.current = false;
              setBounds(undefined);
              setSelected([]);
            }}
          />
        ) : properties.length > 0 ? (
          <Chip label="Enquadrar" onPress={fit} />
        ) : null}
      </View>
      {!!selected.length && (
        <FlatList
          horizontal
          style={{ flexGrow: 0 }}
          key={selected.join('-')}
          data={properties.filter((p) => selected.includes(p.id))}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item: p }) => (
            <View
              style={{
                width: 264,
                borderRadius: 14,
                backgroundColor: 'white',
                overflow: 'hidden',
              }}
            >
              <Pressable
                accessibilityRole="button"
                style={{ flexDirection: 'row', gap: 10, padding: 8 }}
                onPress={() => router.push({ pathname: '/imoveis/[id]', params: { id: p.id } })}
              >
                {p.cover_photo?.url && (
                  <Image
                    source={{ uri: p.cover_photo.url }}
                    style={{ width: 65, height: 65, borderRadius: 10 }}
                  />
                )}
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontWeight: '900' }}>{propertyPrice(p)}</Text>
                  <Text numberOfLines={1}>{p.title}</Text>
                  <Text numberOfLines={1} style={{ color: colors.textMuted }}>
                    {propertyLocation(p)}
                  </Text>
                </View>
              </Pressable>
              <Actions property={p} />
            </View>
          )}
        />
      )}
    </Screen>
  );
}
export default function MapScreen() {
  const filters = useSearch((s) => s.filters);
  if (
    Platform.OS === 'web' ||
    (Platform.OS === 'android' && !env.mapsAndroidKey && !isRunningInExpoGo())
  )
    return (
      <Screen>
        <StateView
          title="Mapa indisponível neste ambiente"
          description="Consulte os mesmos imóveis e filtros em lista."
          actionLabel="Ver imóveis"
          onAction={() => router.navigate('/buscar')}
        />
      </Screen>
    );
  return <MapResults key={JSON.stringify(filters)} filters={filters} />;
}
