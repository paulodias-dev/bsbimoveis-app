import { Gallery } from '@/components/properties/Gallery';
import { ApiRequestError } from '@/types/api';
import { useScope } from '@/features/discovery/queries';
import { Actions, CompareLink } from '@/features/discovery/Actions';
import { useListing } from '@/features/discovery/queries';
import { Contact } from '@/features/commerce/Contact';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { env } from '@/config/env';

import { colors, radius, spacing } from '@/theme/tokens';
import type { PropertyPhoto } from '@/types/api';
import { propertyLocation, propertyPrice, purposeLabel } from '@/utils/format';

export default function PropertyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const owner = useScope();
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

  return (
    <Screen>
      {propertyQuery.isRefetchError && (
        <Button
          variant="secondary"
          label="Dados antigos · Tentar atualizar"
          onPress={() => void propertyQuery.refetch()}
        />
      )}
      <View style={styles.header}>
        <Text style={styles.badge}>{purposeLabel(property.purpose)}</Text>
        <Text style={styles.title}>{property.title}</Text>
        <Text style={styles.location}>
          {propertyLocation(property) || 'Localização não informada'}
        </Text>
        <Text style={styles.price}>{propertyPrice(property)}</Text>
      </View>

      <Gallery key={property.id} photos={photos} />
      <View style={styles.actions}>
        <Actions property={property} />
        <CompareLink />
        <Button
          label="Compartilhar anúncio"
          variant="secondary"
          onPress={() =>
            void Share.share({
              title: property.title,
              message: `${property.title}\n${env.frontendUrl}/imoveis/${property.id}`,
            }).catch(() => Alert.alert('Não foi possível compartilhar o anúncio.'))
          }
        />
        <Contact
          key={owner + '-' + property.id}
          id={property.id}
          title={property.title}
          advertiser={property.user_id}
        />
      </View>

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

      <Card>
        <Text style={styles.sectionTitle}>Descrição</Text>
        <Text style={styles.description}>
          {property.description?.trim() ||
            'O anunciante ainda não informou uma descrição detalhada.'}
        </Text>
      </Card>

      {property.amenities.length > 0 ? (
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
    </Screen>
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
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '900',
  },
  location: {
    color: colors.textMuted,
    fontSize: 15,
  },
  price: {
    color: colors.brandDark,
    fontSize: 24,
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
