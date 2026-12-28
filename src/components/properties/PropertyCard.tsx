import { useState } from 'react';
import { View, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
    { icon: 'resize-outline' as const, value: area ? area + ' m²' : '' },
    {
      icon: 'bed-outline' as const,
      value: p.bedrooms != null ? p.bedrooms + (p.bedrooms === 1 ? ' quarto' : ' quartos') : '',
    },
    {
      icon: 'car-outline' as const,
      value:
        p.parking_spaces != null
          ? p.parking_spaces + (p.parking_spaces === 1 ? ' vaga' : ' vagas')
          : '',
    },
    ...(!compact
      ? [
          {
            icon: 'water-outline' as const,
            value:
              p.bathrooms != null
                ? p.bathrooms + (p.bathrooms === 1 ? ' banheiro' : ' banheiros')
                : '',
          },
        ]
      : []),
  ].filter((s) => s.value);
  return (
    <View
      style={{
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: 'white',
        overflow: 'hidden',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={p.title + ' · ' + propertyPrice(p)}
        onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
      >
        <View
          style={{
            width: '100%',
            aspectRatio: 1.65,
            maxHeight: 370,
            backgroundColor: colors.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {url && url !== failed ? (
            <Image
              source={{ uri: url }}
              resizeMode="cover"
              onError={() => setFailed(url)}
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <View style={{ alignItems: 'center', gap: 5 }}>
              <Ionicons name="image-outline" size={26} color={colors.textMuted} />
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Foto indisponível</Text>
            </View>
          )}
          <View
            style={{
              position: 'absolute',
              left: 10,
              top: 10,
              backgroundColor: '#15233bdf',
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 20,
            }}
          >
            <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
              {p.is_featured ? 'Destaque · ' : ''}
              {purposeLabel(p.purpose)}
            </Text>
          </View>
          {!!url && url !== failed && p.photos_count > 1 && (
            <View
              style={{
                position: 'absolute',
                right: 10,
                bottom: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: '#15233bdf',
                borderRadius: 20,
                paddingHorizontal: 8,
                paddingVertical: 4,
              }}
            >
              <Ionicons name="images-outline" size={14} color="white" />
              <Text style={{ fontSize: 12, color: 'white' }}>{p.photos_count}</Text>
            </View>
          )}
        </View>
        <View style={{ padding: 14, gap: 6 }}>
          <Text style={{ fontSize: typeScale.price, fontWeight: '700', color: colors.text }}>
            {propertyPrice(p)}
          </Text>
          <Text numberOfLines={2} style={{ fontSize: 16, fontWeight: '600' }}>
            {p.title}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location-outline" size={16} color={colors.textMuted} />
            <Text numberOfLines={1} style={{ flex: 1, color: colors.textMuted, fontSize: 14 }}>
              {propertyLocation(p)}
            </Text>
          </View>
          {!!specs.length && (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 12,
                borderTopWidth: 1,
                borderColor: colors.border,
                marginTop: 4,
                paddingTop: 10,
              }}
            >
              {specs.map((s) => (
                <View
                  key={s.icon}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                  <Ionicons name={s.icon} size={16} color={colors.textMuted} />
                  <Text style={{ fontSize: 13, color: colors.textMuted }}>{s.value}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Pressable>
      {discovery && (
        <View
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            borderRadius: 22,
            overflow: 'hidden',
          }}
        >
          <Actions only="heart" property={p} />
        </View>
      )}
      {discovery && !compact && (
        <View style={{ alignItems: 'flex-start', paddingHorizontal: 14, paddingBottom: 6 }}>
          <Actions only="compare" property={p} />
        </View>
      )}
    </View>
  );
}
