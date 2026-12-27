import { useState } from 'react';
import { Actions } from '@/features/discovery/Actions';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Property } from '@/types/api';
import { colors, radius, spacing } from '@/theme/tokens';
import { propertyLocation, propertyPrice, purposeLabel } from '@/utils/format';

interface PropertyCardProps {
  discovery?: boolean;
  property: Property;
  onPress: () => void;
}

export function PropertyCard({ property, onPress, discovery = true }: PropertyCardProps) {
  const [failed, setFailed] = useState<string>();
  const imageUrl = property.cover_photo?.url ?? property.photos?.[0]?.url ?? null;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        {imageUrl && imageUrl !== failed ? (
          <Image
            accessibilityLabel={property.title}
            onError={() => setFailed(imageUrl)}
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imageFallback]}>
            <Text style={styles.imageFallbackText}>
              {imageUrl ? 'Foto indisponível' : 'Sem foto'}
            </Text>
          </View>
        )}

        {property.is_featured && (
          <Text
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              backgroundColor: '#182741',
              color: 'white',
              fontWeight: '800',
              fontSize: 12,
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderRadius: 16,
            }}
          >
            Destaque
          </Text>
        )}
        <View style={styles.body}>
          <View style={styles.topline}>
            <Text style={styles.badge}>{purposeLabel(property.purpose)}</Text>
            <Text style={styles.price}>{propertyPrice(property)}</Text>
          </View>

          <Text numberOfLines={2} style={styles.title}>
            {property.title}
          </Text>
          <Text numberOfLines={1} style={styles.location}>
            {propertyLocation(property) || 'Localização não informada'}
          </Text>

          <View style={styles.specs}>
            <Text style={styles.spec}>{property.bedrooms ?? '—'} quartos</Text>
            <Text style={styles.spec}>{property.bathrooms ?? '—'} banheiros</Text>
            <Text style={styles.spec}>
              {property.area_useful ?? property.area_total ?? '—'} m²
            </Text>
          </View>
        </View>
      </Pressable>
      {discovery && <Actions property={property} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.88,
  },
  image: {
    width: '100%',
    height: 190,
    backgroundColor: colors.surfaceAlt,
  },
  imageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageFallbackText: {
    color: colors.textMuted,
    fontWeight: '700',
  },
  body: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  topline: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badge: {
    color: colors.brandDark,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: 12,
    fontWeight: '800',
  },
  price: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  title: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },
  location: {
    color: colors.textMuted,
    fontSize: 13,
  },
  specs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  spec: {
    color: colors.textMuted,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: 12,
    fontWeight: '600',
  },
});
