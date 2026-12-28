import { Tabs, router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Animated, Pressable, View, Platform, StyleSheet } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { colors } from '@/theme/tokens';
import { Text, feedback } from '@/components/ui/Kit';
import { tabs, activeTab, panelLabel, panelDestination } from '@/navigation/destinations';
import { TabSurfaceProvider, useTabSurface, tabBarHeight } from '@/navigation/TabSurface';
import { useAuth } from '@/features/auth/AuthProvider';

export const unstable_settings = { anchor: 'index' };

function supportsGlass() {
  if (Platform.OS !== 'ios') return false;
  try {
    return isLiquidGlassAvailable();
  } catch {
    return false;
  }
}

function GlassBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const surface = useTabSurface()!;
  const { isAuthenticated, isBootstrapping } = useAuth();
  const current = state.routes[state.index]?.name ?? 'index';
  const selectedName = activeTab(current, isAuthenticated);
  const selectedIndex = tabs.findIndex((t) => t.name === selectedName);
  const [width, setWidth] = useState(0);
  const cell = width / tabs.length;
  const offset = useRef(new Animated.Value(0)).current;
  const hasLayout = useRef(false);
  const nativeGlass = supportsGlass() && !surface.reduceTransparency;

  useEffect(() => {
    if (!cell || selectedIndex < 0) return;
    const next = selectedIndex * cell;
    if (!hasLayout.current || surface.reduceMotion) {
      offset.setValue(next);
      hasLayout.current = true;
      return;
    }
    const animation = Animated.spring(offset, {
      toValue: next,
      stiffness: 235,
      damping: 27,
      mass: 0.82,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [selectedIndex, cell, offset, surface.reduceMotion]);

  if (surface.hidden) return null;
  const useBlur =
    !surface.reduceTransparency &&
    !nativeGlass &&
    (Platform.OS !== 'android' || (!!surface.target && current !== 'ver-no-mapa'));
  return (
    <View pointerEvents="box-none" style={[styles.floating, { bottom: surface.bottom }]}>
      <View style={styles.shell}>
        <View pointerEvents="none" style={styles.material}>
          {nativeGlass ? (
            <GlassView
              glassEffectStyle="regular"
              colorScheme="light"
              tintColor="rgba(245,252,249,0.38)"
              style={[StyleSheet.absoluteFill, { borderRadius: 38 }]}
            />
          ) : useBlur ? (
            <BlurView
              key={current}
              intensity={70}
              tint="light"
              blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
              blurTarget={surface.target}
              style={[StyleSheet.absoluteFill, { borderRadius: 38 }]}
            />
          ) : null}
          {!nativeGlass && (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: surface.reduceTransparency
                    ? '#FFFFFF'
                    : 'rgba(249,253,251,0.73)',
                },
              ]}
            />
          )}
          <View style={styles.rim} />
        </View>
        <View style={styles.items} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {cell > 0 && selectedIndex >= 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.selected,
                { width: cell - 6, transform: [{ translateX: offset }] },
              ]}
            />
          )}
          {tabs.map((item) => {
            const center = item.name === 'announce';
            const account = item.name === 'area-do-usuario';
            const selected = !center && selectedName === item.name;
            const color = selected ? colors.brandDark : colors.text;
            const label = account ? panelLabel(isAuthenticated) : item.label;
            return (
              <Pressable
                key={item.name}
                accessibilityRole={center ? 'button' : 'tab'}
                accessibilityLabel={label}
                accessibilityState={
                  center ? undefined : { selected, disabled: account && isBootstrapping }
                }
                disabled={account && isBootstrapping}
                onPress={() => {
                  feedback();
                  if (center) {
                    router.push(item.path);
                    return;
                  }
                  if (account && !isAuthenticated) {
                    router.push({
                      pathname: panelDestination(false),
                      params: { returnTo: panelDestination(true) },
                    });
                    return;
                  }
                  const route = state.routes.find((r) => r.name === item.name);
                  if (!route) return;
                  const event = emitter.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!event.defaultPrevented && current !== item.name)
                    navigateToTab(route.key);
                }}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.72 }]}
              >
                {center ? (
                  <View style={styles.action}>
                    <Ionicons name="add" size={29} color="white" />
                  </View>
                ) : (
                  <Ionicons
                    name={account && !isAuthenticated ? 'log-in-outline' : item.icon}
                    color={color}
                    size={23}
                  />
                )}
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    fontSize: 11,
                    fontWeight: selected || center ? '700' : '600',
                    color: center ? colors.brandDark : color,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function Navigation() {
  const surface = useTabSurface()!;
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        animation: surface.reduceMotion ? 'none' : 'fade',
        sceneStyle: { backgroundColor: colors.surface },
        tabBarStyle: { position: 'absolute' },
      }}
      tabBar={(props) => <GlassBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="buscar" />
      <Tabs.Screen name="ver-no-mapa" />
      <Tabs.Screen name="area-do-usuario" />
      <Tabs.Screen name="favoritos" />
      <Tabs.Screen name="anuncios" />
      <Tabs.Screen name="conta" />
    </Tabs>
  );
}
export default function Layout() {
  return (
    <TabSurfaceProvider>
      <Navigation />
    </TabSurfaceProvider>
  );
}

const styles = StyleSheet.create({
  floating: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 30,
    elevation: 12,
  },
  shell: {
    width: '100%',
    maxWidth: 540,
    height: tabBarHeight,
    borderRadius: 38,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 17,
    elevation: 8,
  },
  material: {
    ...StyleSheet.absoluteFill,
    borderRadius: 38,
    overflow: 'hidden',
    backgroundColor: 'rgba(235,247,239,0.18)',
  },
  rim: {
    ...StyleSheet.absoluteFill,
    borderRadius: 38,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.88)',
  },
  items: { flex: 1, marginHorizontal: 5, flexDirection: 'row', alignItems: 'center' },
  selected: {
    position: 'absolute',
    left: 3,
    top: 8,
    bottom: 8,
    borderRadius: 30,
    backgroundColor: 'rgba(6,130,74,0.13)',
    borderColor: 'rgba(6,130,74,0.17)',
    borderWidth: 1,
  },
  item: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    minWidth: 0,
    paddingHorizontal: 1,
  },
  action: {
    width: 43,
    height: 43,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    shadowColor: colors.brandDark,
    shadowOpacity: 0.25,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
});
