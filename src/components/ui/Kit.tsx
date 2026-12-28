import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import {
  Text as NativeText,
  StyleSheet,
  View,
  Pressable,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Image,
  type TextProps,
} from 'react-native';
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { isLoaded } from 'expo-font';
import { colors, typeScale } from '@/theme/tokens';

export function Text({ style, ...rest }: TextProps) {
  const weight = Number(StyleSheet.flatten(style)?.fontWeight ?? 400);
  const family =
    weight >= 800
      ? 'Inter_800ExtraBold'
      : weight >= 700
        ? 'Inter_700Bold'
        : weight >= 500
          ? 'Inter_600SemiBold'
          : 'Inter_400Regular';
  return (
    <NativeText
      {...rest}
      style={[
        { color: colors.text },
        style,
        isLoaded(family) && { fontFamily: family, fontWeight: 'normal' },
      ]}
    />
  );
}
const feedbackKey = 'bsb:preferences:haptics';
export const useFeedbackPreference = create<{ enabled: boolean }>(() => ({ enabled: true }));
export function setFeedbackEnabled(enabled: boolean) {
  useFeedbackPreference.setState({ enabled });
  void AsyncStorage.setItem(feedbackKey, String(enabled)).catch(() => undefined);
}
export function useLoadPreferences() {
  useEffect(() => {
    let mounted = true;
    const initial = useFeedbackPreference.getState();
    void AsyncStorage.getItem(feedbackKey)
      .then((value) => {
        if (mounted && initial === useFeedbackPreference.getState() && value === 'false')
          useFeedbackPreference.setState({ enabled: false });
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);
}
export function feedback() {
  if (!useFeedbackPreference.getState().enabled) return;
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}
export function Brand() {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      <Image source={require('../../../assets/splash.png')} style={{ width: 46, height: 46 }} />
      <Text style={{ fontSize: typeScale.brand, letterSpacing: -0.4, fontWeight: '700' }}>
        BSB Imóveis
      </Text>
    </View>
  );
}
type Icon = ComponentProps<typeof Ionicons>['name'];
export function Row({
  icon,
  label,
  onPress,
  tone = 'default',
  caption,
}: {
  icon: Icon;
  label: string;
  onPress: () => void;
  tone?: 'default' | 'danger' | 'accent';
  caption?: string;
}) {
  const color =
    tone === 'danger' ? colors.danger : tone === 'accent' ? colors.brand : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 12,
        paddingVertical: 12,
        minHeight: 54,
        backgroundColor: pressed || tone === 'accent' ? colors.brandSoft : colors.white,
        borderRadius: 12,
      })}
    >
      <Ionicons name={icon} size={22} color={color} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color, fontSize: 15, fontWeight: '600' }}>{label}</Text>
        {caption && <Text style={{ color: colors.textMuted, fontSize: 13 }}>{caption}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
    </Pressable>
  );
}
export function Sheet({
  children,
  title,
  close,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
}) {
  const { bottom, top } = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: '#15233b66',
          paddingTop: top + 12,
        }}
      >
        <Pressable
          accessibilityLabel="Fechar"
          accessibilityRole="button"
          style={StyleSheet.absoluteFill}
          onPress={close}
        />
        <View
          style={{
            maxHeight: '94%',
            width: '100%',
            maxWidth: 660,
            alignSelf: 'center',
            paddingBottom: bottom + 12,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: 'white',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              paddingHorizontal: 20,
              paddingTop: 12,
              alignItems: 'center',
            }}
          >
            <Text
              numberOfLines={2}
              style={{ flex: 1, fontSize: typeScale.sheet, fontWeight: '700' }}
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={close}
              style={{ padding: 12 }}
            >
              <Ionicons name="close" size={24} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 12, gap: 6 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function Skeleton() {
  const fade = useRef(new Animated.Value(0.48)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence(
        [1, 0.48].map((toValue) =>
          Animated.timing(fade, {
            toValue,
            duration: 750,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ),
      ),
    );
    loop.start();
    return () => loop.stop();
  }, [fade]);
  return (
    <Animated.View
      accessibilityLabel="Carregando"
      style={{ opacity: fade, gap: 10, width: '100%' }}
    >
      {[170, 18, 13].map((height, i) => (
        <View
          key={i}
          style={{
            height,
            width: i === 0 ? '100%' : i === 1 ? '65%' : '42%',
            backgroundColor: colors.border,
            borderRadius: 14,
          }}
        />
      ))}
    </Animated.View>
  );
}
