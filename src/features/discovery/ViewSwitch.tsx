import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Kit';
import { colors } from '@/theme/tokens';

export function ViewSwitch({ mode }: { mode: 'list' | 'map' }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surfaceAlt,
        borderRadius: 16,
        padding: 3,
        alignSelf: 'flex-start',
      }}
    >
      {(['list', 'map'] as const).map((item) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          accessibilityLabel={item === 'list' ? 'Ver em lista' : 'Ver no mapa'}
          accessibilityState={{ selected: mode === item }}
          onPress={() => {
            if (mode !== item) router.navigate(item === 'list' ? '/buscar' : '/ver-no-mapa');
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            minHeight: 38,
            paddingHorizontal: 12,
            borderRadius: 13,
            backgroundColor: mode === item ? colors.brand : 'transparent',
          }}
        >
          <Ionicons
            name={item === 'list' ? 'list-outline' : 'map-outline'}
            size={18}
            color={mode === item ? 'white' : colors.textMuted}
          />
          <Text
            style={{
              fontSize: 14,
              fontWeight: '600',
              color: mode === item ? 'white' : colors.text,
            }}
          >
            {item === 'list' ? 'Lista' : 'Mapa'}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
