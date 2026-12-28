import { Tabs } from 'expo-router';
import { Pressable, View, Keyboard, Platform } from 'react-native';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/tokens';
import { Text, feedback } from '@/components/ui/Kit';
import { tabs, activeTab } from '@/navigation/destinations';

export const unstable_settings = { anchor: 'index' };
export default function Layout() {
  const { bottom } = useSafeAreaInsets();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const open = Keyboard.addListener('keyboardDidShow', () => setHidden(true)),
      close = Keyboard.addListener('keyboardDidHide', () => setHidden(false));
    return () => {
      open.remove();
      close.remove();
    };
  }, []);
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{ headerShown: false }}
      tabBar={({ state, emitter, navigateToTab }) => {
        const current = state.routes[state.index]?.name ?? 'index';
        if (hidden) return null;
        return (
          <View
            style={{
              flexDirection: 'row',
              borderTopWidth: 1,
              borderColor: colors.border,
              backgroundColor: 'white',
              paddingBottom: Math.max(bottom, 6),
            }}
          >
            {tabs.map((item) => {
              const selected = activeTab(current) === item.name;
              const color = selected ? colors.brand : colors.textMuted;
              return (
                <Pressable
                  accessibilityRole="tab"
                  key={item.name}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    const route = state.routes.find((r) => r.name === item.name);
                    if (!route) return;
                    const event = emitter.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!event.defaultPrevented) {
                      feedback();
                      navigateToTab(route.key);
                    }
                  }}
                  style={{
                    flex: item.name === 'anuncios' ? 1.35 : 1,
                    gap: 4,
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 62,
                  }}
                >
                  <Ionicons name={item.icon} color={color} size={24} />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ color, fontSize: 12, fontWeight: selected ? '700' : '500' }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        );
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="favoritos" />
      <Tabs.Screen name="anuncios" />
      <Tabs.Screen name="conta" />
      <Tabs.Screen name="buscar" />
      <Tabs.Screen name="ver-no-mapa" />
    </Tabs>
  );
}
