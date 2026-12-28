import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/Kit';
import { Actions } from '@/features/discovery/Actions';
import { colors } from '@/theme/tokens';
import type { Property } from '@/types/api';
import { propertyLocation, propertyPrice, purposeLabel } from '@/utils/format';

export function PropertyGridCard({
  property: p,
  onPress,
}: {
  property: Property;
  onPress: () => void;
}) {
  const url = p.cover_photo?.url ?? p.photos?.[0]?.url;
  const [failed, setFailed] = useState<string>();
  const area = p.area_useful ?? p.area_total;
  const specs = [
    ...(p.bedrooms != null
      ? [
          {
            icon: 'bed-outline' as const,
            value: String(p.bedrooms),
            label: 'quartos',
          },
        ]
      : []),
    ...(area != null
      ? [
          {
            icon: 'resize-outline' as const,
            value: area + ' m²',
            label: 'área',
          },
        ]
      : []),
    ...(p.parking_spaces != null
      ? [
          {
            icon: 'car-outline' as const,
            value: String(p.parking_spaces),
            label: 'vagas',
          },
        ]
      : []),
  ];
  return (
    <View
      style={{
        flex: 1,
        borderRadius: 16,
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
        style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.82 : 1 })}
      >
        <View
          style={{
            aspectRatio: 1.25,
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
            <Ionicons name="image-outline" size={26} color={colors.textMuted} />
          )}
          <View
            style={{
              position: 'absolute',
              left: 6,
              bottom: 6,
              backgroundColor: '#15233bdf',
              borderRadius: 12,
              paddingHorizontal: 7,
              paddingVertical: 3,
            }}
          >
            <Text numberOfLines={1} style={{ color: 'white', fontSize: 10, fontWeight: '600' }}>
              {purposeLabel(p.purpose)}
            </Text>
          </View>
        </View>
        <View style={{ flex: 1, padding: 10, gap: 5 }}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{ fontSize: 17, fontWeight: '700' }}
          >
            {propertyPrice(p)}
          </Text>
          <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '600' }}>
            {p.title}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textMuted }}>
            {propertyLocation(p)}
          </Text>
          {!!specs.length && (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 4,
              }}
            >
              {specs.map((s) => (
                <View
                  key={s.icon}
                  accessible
                  accessibilityLabel={s.value + ' ' + s.label}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                >
                  <Ionicons name={s.icon} size={15} color={colors.textMuted} />
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{s.value}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Pressable>
      <View
        style={{
          position: 'absolute',
          top: 5,
          right: 5,
          borderRadius: 22,
          overflow: 'hidden',
        }}
      >
        <Actions only="heart" property={p} />
      </View>
      <View
        style={{
          alignItems: 'flex-start',
          paddingHorizontal: 6,
          borderTopWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Actions only="compare" property={p} />
      </View>
    </View>
  );
}
