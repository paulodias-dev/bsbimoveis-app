import { Ionicons } from '@expo/vector-icons';
import { Pressable, Linking } from 'react-native';
import { useState } from 'react';
import { Row } from '@/components/ui/Kit';
import { backOrHome } from '@/navigation/publicNavigation';
import { point, emptyFilters } from '@/features/discovery/model';
import { useListings } from '@/features/discovery/queries';
import type { Property } from '@/types/api';
import { PropertyCard } from '@/components/properties/PropertyCard';
import { formatCurrency } from '@/utils/format';
import { Gallery } from '@/components/properties/Gallery';
import { ApiRequestError } from '@/types/api';
import { useScope } from '@/features/discovery/queries';
import { Actions, CompareLink } from '@/features/discovery/Actions';
import { useListing } from '@/features/discovery/queries';
import { Contact } from '@/features/commerce/Contact';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Text } from '@/components/ui/Kit';
import { Alert, Share, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { env } from '@/config/env';

import { colors, radius, spacing, typeScale } from '@/theme/tokens';
import type { PropertyPhoto } from '@/types/api';
import { propertyLocation, propertyPrice, purposeLabel } from '@/utils/format';

export default function PropertyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const owner = useScope();
  const [expanded, expand] = useState(false);
  const propertyId = Number(id);
  const propertyQuery = useListing(propertyId);
  const property = propertyQuery.data?.data;
  const photos = useMemo(() => {
    if (!property) return [];
    const source = [property.cover_photo, ...(property.photos ?? [])].filter(
      (photo): photo is PropertyPhoto => Boolean(photo?.url),
    );
    return source.filter(
      (photo, index) => source.findIndex((item) => item.url === photo.url) === index,
    );
  }, [property]);

  if (propertyQuery.isLoading) {
    return (
      <Screen>
        <StateView title="Carregando imóvel..." loading />
      </Screen>
    );
  }

  if (
    propertyQuery.error &&
    !property &&
    !(propertyQuery.error instanceof ApiRequestError && propertyQuery.error.status === 404)
  ) {
    return (
      <Screen>
        <StateView
          title="Não foi possível carregar o imóvel"
          description={propertyQuery.error.message}
          actionLabel="Tentar novamente"
          onAction={() => void propertyQuery.refetch()}
        />
      </Screen>
    );
  }
  if (!property) {
    return (
      <Screen>
        <StateView
          title="Imóvel não encontrado"
          description={propertyQuery.error?.message}
          actionLabel="Voltar para a busca"
          onAction={() => router.replace('/buscar')}
        />
      </Screen>
    );
  }

  const contact = { id: property.id, advertiser: property.user_id, title: property.title };
  const geo = point(property);
  const info = [
    ['resize-outline', property.area_useful ?? property.area_total, 'm²'],
    ['bed-outline', property.bedrooms, 'quartos'],
    ['car-outline', property.parking_spaces, 'vagas'],
  ] as const;
  const circle = {
    backgroundColor: 'white',
    borderRadius: 23,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;
  const description = property.description?.trim() || 'Descrição ainda não informada.';
  return (
    <Screen
      contentStyle={{ paddingTop: 0 }}
      footer={
        owner === property.user_id ? (
          <Button label="Meus anúncios" onPress={() => router.navigate('/anuncios')} />
        ) : (
          <Contact key={owner + '-' + property.id} {...contact} />
        )
      }
    >
      <View style={{ marginHorizontal: -16 }}>
        <Gallery key={property.id} photos={photos} />
        <View
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            right: 12,
            flexDirection: 'row',
            gap: 10,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={circle}
            onPress={() => backOrHome(router)}
          >
            <Ionicons name="arrow-back" size={23} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compartilhar anúncio"
            style={circle}
            onPress={() =>
              void Share.share({
                title: property.title,
                message: property.title + '\n' + env.frontendUrl + '/imoveis/' + property.id,
              }).catch(() => Alert.alert('Falha ao compartilhar.'))
            }
          >
            <Ionicons name="share-outline" size={22} color={colors.text} />
          </Pressable>
          <Actions only="heart" property={property} />
        </View>
      </View>
      {propertyQuery.isRefetchError && (
        <Button
          variant="secondary"
          label="Dados antigos · Tentar atualizar"
          onPress={() => void propertyQuery.refetch()}
        />
      )}
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: typeScale.price, fontWeight: '700', letterSpacing: -0.3 }}>
          {propertyPrice(property)}
        </Text>
        <Text
          accessibilityRole="header"
          style={{ fontSize: typeScale.page, fontWeight: '700' }}
        >
          {property.title}
        </Text>
        <Text style={styles.location}>
          {purposeLabel(property.purpose)} · {propertyLocation(property)}
        </Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderColor: colors.border,
        }}
      >
        {info.map(([icon, n, label]) => (
          <View key={label} style={{ flex: 1, gap: 6, alignItems: 'center' }}>
            <Ionicons name={icon} size={23} color={colors.text} />
            <Text style={{ fontWeight: '600' }}>
              {n ?? '—'} {Number(n) === 1 ? label.replace(/s$/, '') : label}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.sectionTitle}>Sobre o imóvel</Text>
        <Text
          style={styles.description}
          numberOfLines={expanded || description.length <= 100 ? undefined : 4}
        >
          {description}
        </Text>
        {description.length > 100 && (
          <Pressable onPress={() => expand(!expanded)} accessibilityRole="button" hitSlop={10}>
            <Text style={{ color: colors.brand, fontWeight: '700' }}>
              {expanded ? 'Ler menos' : 'Ler mais'}
            </Text>
          </Pressable>
        )}
      </View>
      <Contact key={'alert-' + owner + '-' + property.id} alertOnly {...contact} />
      <Actions only="compare" property={property} />
      <CompareLink />
      <Card>
        <Text style={styles.sectionTitle}>Características</Text>
        <View style={styles.specGrid}>
          {[
            ['Quartos', property.bedrooms ?? 'Não informado'],
            ['Banheiros', property.bathrooms ?? 'Não informado'],
            ['Garagem', property.parking_spaces ?? 'Não informado'],
            [
              'Área útil',
              property.area_useful ? `${property.area_useful} m²` : 'Não informado',
            ],
            ['Área total', property.area_total ? `${property.area_total} m²` : 'Não informado'],
            ['Categoria', property.category?.name ?? 'Não informado'],
          ].map(([label, value]) => (
            <View key={String(label)} style={styles.specItem}>
              <Text style={styles.specLabel}>{label}</Text>
              <Text style={styles.specValue}>{value}</Text>
            </View>
          ))}
        </View>
      </Card>

      {(property.condo_fee != null || property.iptu != null) && (
        <Card>
          {property.condo_fee != null && (
            <Text>Condomínio · {formatCurrency(property.condo_fee)}</Text>
          )}
          {property.iptu != null && <Text>IPTU · {formatCurrency(property.iptu)}</Text>}
        </Card>
      )}
      {property.amenities?.length > 0 ? (
        <Card>
          <Text style={styles.sectionTitle}>Comodidades</Text>
          <View style={styles.amenities}>
            {property.amenities.map((amenity) => (
              <Text key={amenity.id} style={styles.amenity}>
                {amenity.name}
              </Text>
            ))}
          </View>
        </Card>
      ) : null}
      {geo && (
        <Row
          icon="map-outline"
          label="Ver localização no mapa"
          caption={propertyLocation(property)}
          onPress={() =>
            void Linking.openURL(
              'https://www.google.com/maps/search/?api=1&query=' +
                geo.latitude +
                ',' +
                geo.longitude,
            ).catch(() => Alert.alert('Mapa indisponível.'))
          }
        />
      )}
      {property.user && (
        <Card>
          <Text style={{ fontWeight: '700', fontSize: 17 }}>Anunciante</Text>
          <Text>{property.user.company_name || property.user.name}</Text>
          {!!property.user.creci && <Text>CRECI {property.user.creci}</Text>}
        </Card>
      )}
      {property.city && <Similar p={property} />}
    </Screen>
  );
}

function Similar({ p }: { p: Property }) {
  const query = useListings('results', {
    ...emptyFilters,
    city: p.city ?? '',
    state: p.state ?? '',
    purpose: p.purpose,
    category_id: p.category_id ? String(p.category_id) : '',
  });
  const options = query.data?.pages[0]?.data.filter((v) => v.id !== p.id).slice(0, 3);
  if (!options?.length) return null;
  return (
    <>
      <Text style={styles.sectionTitle}>Imóveis semelhantes</Text>
      {options.map((item) => (
        <PropertyCard
          compact
          key={item.id}
          property={item}
          onPress={() => router.push({ pathname: '/imoveis/[id]', params: { id: item.id } })}
        />
      ))}
    </>
  );
}
const styles = StyleSheet.create({
  header: {
    gap: spacing.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    color: colors.brandDark,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: typeScale.page,
    lineHeight: 26,
    fontWeight: '900',
  },
  location: {
    color: colors.textMuted,
    fontSize: 15,
  },
  price: {
    color: colors.brandDark,
    fontSize: typeScale.price,
    fontWeight: '900',
  },
  actions: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: spacing.md,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  specItem: {
    width: '48%',
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    gap: spacing.xs,
  },
  specLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  specValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  description: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 23,
  },
  amenities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  amenity: {
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    color: colors.brandDark,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    fontWeight: '700',
  },
});
