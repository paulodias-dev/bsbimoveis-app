import { ViewSwitch } from '@/features/discovery/ViewSwitch';
import { propertyMapAvailable } from '@/components/maps/availability';
import { StateView } from '@/components/ui/StateView';
import { useEffect, useRef, useState } from 'react';
import { Text } from '@/components/ui/Kit';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, type Region } from '@/components/maps/NativeMap';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { CompareLink } from '@/features/discovery/Actions';
import { Chip, FilterButton } from '@/features/discovery/Filters';
import { groups, point, uniqueProperties, type Filters } from '@/features/discovery/model';
import { useListings, useSearch } from '@/features/discovery/queries';
import { colors } from '@/theme/tokens';
import { propertyPrice, propertyLocation } from '@/utils/format';

const brasil: Region = {
  latitude: -14,
  longitude: -52,
  latitudeDelta: 47,
  longitudeDelta: 47,
};
function MapResults({ filters }: { filters: Filters }) {
  const ref = useRef<MapView>(null);
  const { bounds, setBounds } = useSearch();
  const [region, setRegion] = useState(bounds ?? brasil);
  const [selected, setSelected] = useState<number[]>([]);
  const [selectedMarkerKey, setSelectedMarkerKey] = useState<string>();
  const [locating, setLocating] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const initialFit = useRef(false);
  const query = useListings('map', filters, bounds);
  const properties = uniqueProperties(query.data?.pages ?? []).filter((p) => point(p));
  const clusters = groups(properties, region);
  const total = query.data?.pages[0]?.meta.total;
  const { width: windowWidth } = useWindowDimensions();
  const previewWidth = Math.min(Math.max(windowWidth - 44, 270), 360);
  function fit() {
    const coords = properties.flatMap((p) => point(p) ?? []);
    if (!coords.length || !ref.current) return;
    const first = coords[0]!;
    if (coords.every((c) => c.latitude === first.latitude && c.longitude === first.longitude))
      ref.current.animateToRegion({
        ...first,
        latitudeDelta: 0.07,
        longitudeDelta: 0.07,
      });
    else
      ref.current.fitToCoordinates(coords, {
        edgePadding: { top: 65, bottom: 180, left: 40, right: 40 },
        animated: true,
      });
  }
  useEffect(() => {
    if (bounds && ready) ref.current?.animateToRegion(bounds, 250);
    if (!bounds) initialFit.current = false;
    setSelected([]);
    setSelectedMarkerKey(undefined);
  }, [bounds, ready]);
  useEffect(() => {
    if (ready && !bounds && !initialFit.current && properties.length) {
      initialFit.current = true;
      fit();
    }
  });
  function search(next: Region) {
    setSelected([]);
    setSelectedMarkerKey(undefined);
    setBounds({
      latitude: next.latitude,
      longitude: next.longitude,
      latitudeDelta: next.latitudeDelta,
      longitudeDelta: next.longitudeDelta,
    });
    setError('');
  }
  async function locate() {
    if (locating) return;
    setLocating(true);
    setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      setAllowed(permission.granted);
      if (!permission.granted) {
        setError('Localização desativada. Mova o mapa para pesquisar.');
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ViewSwitch mode="map" compact />
        <FilterButton />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Perto de mim"
          disabled={locating}
          onPress={() => void locate()}
          style={{
            minWidth: 44,
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 14,
            backgroundColor: colors.surfaceAlt,
          }}
        >
          {locating ? (
            <ActivityIndicator color={colors.brand} />
          ) : (
            <Ionicons name="locate-outline" size={23} color={colors.brandDark} />
          )}
        </Pressable>
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      <CompareLink />
      <View
        style={{
          flex: 1,
          borderRadius: 20,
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
            if (e.nativeEvent.action !== 'marker-press') {
              setSelected([]);
              setSelectedMarkerKey(undefined);
            }
          }}
        >
          {clusters.map(({ items, coordinate }) => {
            const first = items[0]!;
            const markerKey = first.id + '-' + items.length;
            const active = selectedMarkerKey === markerKey;
            return (
              <Marker
                key={markerKey}
                coordinate={coordinate}
                stopPropagation
                zIndex={active ? 10 : 1}
                onPress={() => {
                  setSelected(items.map((p) => p.id));
                  setSelectedMarkerKey(markerKey);
                }}
              >
                <View
                  style={{
                    backgroundColor: active ? colors.brand : colors.mapMarker,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 18,
                    borderWidth: active ? 2 : 1,
                    borderColor: active ? '#D1FADF' : 'white',
                    shadowColor: colors.brandDark,
                    shadowOpacity: active ? 0.35 : 0,
                    shadowRadius: active ? 5 : 0,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: active ? 5 : 0,
                    transform: [{ scale: active ? 1.08 : 1 }],
                  }}
                >
                  <Text style={{ color: 'white', fontSize: active ? 13 : 12, fontWeight: '700' }}>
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
        {!!selected.length && (
          <View style={{ position: 'absolute', bottom: 10, left: 8, right: 8 }}>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={properties.filter((p) => selected.includes(p.id))}
              keyExtractor={(p) => String(p.id)}
              contentContainerStyle={{ gap: 8 }}
              renderItem={({ item: p }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: '/imoveis/[id]',
                      params: { id: p.id },
                    })
                  }
                  style={{
                    width: previewWidth,
                    minHeight: 112,
                    padding: 10,
                    borderRadius: 18,
                    backgroundColor: 'white',
                    flexDirection: 'row',
                    gap: 12,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: colors.brandSoft,
                  }}
                >
                  {p.cover_photo?.url ? (
                    <Image
                      source={{ uri: p.cover_photo.url }}
                      style={{ width: 88, height: 88, borderRadius: 13 }}
                    />
                  ) : (
                    <View
                      style={{
                        width: 88,
                        height: 88,
                        borderRadius: 13,
                        backgroundColor: colors.surfaceAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="image-outline" size={22} color={colors.textMuted} />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontWeight: '800', fontSize: 19 }}>{propertyPrice(p)}</Text>
                    <Text numberOfLines={2} style={{ fontWeight: '700', fontSize: 14 }}>
                      {p.title}
                    </Text>
                    <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 13 }}>
                      {propertyLocation(p)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              )}
            />
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {query.isFetching && <ActivityIndicator color={colors.brand} />}
        <Text
          accessibilityLiveRegion="polite"
          style={{ flex: 1, color: colors.textMuted, fontSize: 13 }}
        >
          {query.isError
            ? 'Falha ao carregar o mapa'
            : query.isLoading
              ? 'Buscando…'
              : properties.length + ' no mapa de ' + (total ?? '—') + ' resultados'}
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
              setBounds();
              setSelected([]);
            }}
          />
        ) : properties.length > 0 ? (
          <Chip label="Enquadrar" onPress={fit} />
        ) : null}
      </View>
    </Screen>
  );
}
export default function MapScreen() {
  const filters = useSearch((s) => s.filters);
  if (!propertyMapAvailable())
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
