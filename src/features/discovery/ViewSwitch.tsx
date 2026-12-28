import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, feedback } from '@/components/ui/Kit';
import { colors } from '@/theme/tokens';
import { setResultView, useResultView } from './viewPreference';

const views = [
  { id: 'list', label: 'Lista', icon: 'list-outline' },
  { id: 'grid', label: 'Grade', icon: 'grid-outline' },
  { id: 'map', label: 'Mapa', icon: 'map-outline' },
] as const;
export function ViewSwitch({
  mode,
  compact = false,
}: {
  mode: 'list' | 'grid' | 'map';
  compact?: boolean;
}) {
  const preference = useResultView((s) => s.mode);
  const selected = mode === 'map' ? 'map' : preference;
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surfaceAlt,
        borderRadius: 16,
        padding: 3,
        alignSelf: 'flex-start',
      }}
    >
      {views.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="tab"
          accessibilityLabel={
            item.id === 'map' ? 'Ver no mapa' : 'Ver em ' + item.label.toLowerCase()
          }
          accessibilityState={{ selected: selected === item.id }}
          aria-selected={selected === item.id}
          onPress={() => {
            if (selected === item.id) return;
            feedback();
            if (item.id === 'map') router.navigate('/ver-no-mapa');
            else {
              setResultView(item.id);
              if (mode === 'map') router.navigate('/buscar');
            }
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            minHeight: 40,
            paddingHorizontal: compact ? 10 : 8,
            minWidth: compact ? 44 : undefined,
            borderRadius: 13,
            backgroundColor: selected === item.id ? colors.brand : 'transparent',
          }}
        >
          <Ionicons
            name={item.icon}
            size={18}
            color={selected === item.id ? 'white' : colors.textMuted}
          />
          {!compact && (
            <Text
              style={{
                fontSize: 13,
                fontWeight: '600',
                color: selected === item.id ? 'white' : colors.text,
              }}
            >
              {item.label}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}
