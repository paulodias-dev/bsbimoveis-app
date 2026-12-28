import { useState } from 'react';
import { View, Image, Pressable } from 'react-native';
import { Text } from '@/components/ui/Kit';
import { Actions } from '@/features/discovery/Actions';
import { colors, typeScale } from '@/theme/tokens';
import type { Property } from '@/types/api';
import { propertyLocation, propertyPrice, purposeLabel } from '@/utils/format';

export function PropertyCard({
  property: p,
  onPress,
  discovery = true,
  compact = false,
}: {
  property: Property;
  onPress: () => void;
  discovery?: boolean;
  compact?: boolean;
}) {
  const url = p.cover_photo?.url ?? p.photos?.[0]?.url;
  const [failed, setFailed] = useState<string>();
  const area = p.area_useful ?? p.area_total;
  const specs = [
    area && area + ' m²',
    p.bedrooms && p.bedrooms + (p.bedrooms === 1 ? ' quarto' : ' quartos'),
    p.parking_spaces && p.parking_spaces + (p.parking_spaces === 1 ? ' vaga' : ' vagas'),
    !compact && p.bathrooms && p.bathrooms + (p.bathrooms === 1 ? ' banheiro' : ' banheiros'),
  ]
    .filter(Boolean)
    .join('   ·   ');
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => ({ gap: 6, opacity: pressed ? 0.82 : 1 })}
      >
        <View
          style={{
            width: '100%',
            aspectRatio: 1.52,
            maxHeight: 370,
            borderRadius: 17,
            backgroundColor: colors.surfaceAlt,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 6,
          }}
        >
          {url && url !== failed ? (
            <Image
              source={{ uri: url }}
              resizeMode="cover"
              style={{ width: '100%', height: '100%' }}
              onError={() => setFailed(url)}
            />
          ) : (
            <Text>Foto indisponível</Text>
          )}
          {!compact && (
            <Text
              style={{
                position: 'absolute',
                bottom: 12,
                left: 12,
                backgroundColor: '#15233bda',
                color: 'white',
                paddingHorizontal: 10,
                paddingVertical: 6,
                fontSize: 12,
                fontWeight: '600',
                borderRadius: 9,
              }}
            >
              {p.is_featured ? 'Destaque · ' : ''}
              {purposeLabel(p.purpose)}
            </Text>
          )}
        </View>
        <Text style={{ fontSize: typeScale.metric, letterSpacing: -0.3, fontWeight: '700' }}>
          {propertyPrice(p)}
        </Text>
        <Text numberOfLines={1} style={{ fontWeight: '700', fontSize: 16 }}>
          {propertyLocation(p) || p.title}
        </Text>
        {!compact && (
          <Text numberOfLines={1} style={{ color: colors.textMuted }}>
            {p.title}
          </Text>
        )}
        {!!specs && <Text style={{ fontSize: 14, color: colors.textMuted }}>{specs}</Text>}
      </Pressable>
      {discovery && (
        <View style={{ position: 'absolute', top: 12, right: 12 }}>
          <Actions only="heart" property={p} />
        </View>
      )}
      {discovery && !compact && (
        <View style={{ alignItems: 'flex-start' }}>
          <Actions only="compare" property={p} />
        </View>
      )}
    </View>
  );
}
