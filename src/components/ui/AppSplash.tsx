import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '@/theme/tokens';

const logo = require('../../../assets/splash.png');

export function AppSplash() {
  const spin = useRef(new Animated.Value(0)).current;
  const reverseSpin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(-1)).current;
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';
    const animations = [
      Animated.loop(
        Animated.timing(spin, {
          toValue: 1,
          duration: 7_000,
          easing: Easing.linear,
          useNativeDriver,
        }),
      ),
      Animated.loop(
        Animated.timing(reverseSpin, {
          toValue: 1,
          duration: 5_200,
          easing: Easing.linear,
          useNativeDriver,
        }),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 1_350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 1_350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver,
          }),
        ]),
      ),
      Animated.loop(
        Animated.timing(progress, {
          toValue: 1,
          duration: 1_900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver,
        }),
      ),
      Animated.timing(appear, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
    ];

    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [appear, progress, pulse, reverseSpin, spin]);

  const ringRotation = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const reverseRingRotation = reverseSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });
  const logoScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.04],
  });
  const glowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.16, 0.34],
  });
  const progressTranslate = progress.interpolate({
    inputRange: [-1, 1],
    outputRange: [-124, 124],
  });

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.backgroundOrb} />
      <View style={[styles.backgroundOrb, styles.backgroundOrbSecondary]} />

      <Animated.View style={[styles.content, { opacity: appear }]}>
        <Animated.View
          style={[
            styles.logoGlow,
            { opacity: glowOpacity, transform: [{ scale: logoScale }] },
          ]}
        />
        <Animated.View
          accessibilityLabel="Carregando BSB Imóveis"
          style={[styles.logoLoader, { transform: [{ scale: logoScale }] }]}
        >
          <Animated.View
            style={[styles.outerRing, { transform: [{ rotate: ringRotation }] }]}
          />
          <Animated.View
            style={[
              styles.innerRing,
              { transform: [{ rotate: reverseRingRotation }] },
            ]}
          />
          <View style={styles.logoPlate}>
            <Image source={logo} style={styles.logo} resizeMode="contain" />
          </View>
          <View style={[styles.orbitDot, styles.orbitDotTop]} />
          <View style={[styles.orbitDot, styles.orbitDotBottom]} />
        </Animated.View>

        <Text style={styles.brandName}>BSB Imóveis</Text>
        <Text style={styles.tagline}>Seu próximo endereço começa aqui</Text>

        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressGlow, { transform: [{ translateX: progressTranslate }] }]}
          />
        </View>
        <Text style={styles.loadingLabel}>Preparando sua experiência</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  backgroundOrb: {
    position: 'absolute',
    top: -110,
    right: -120,
    width: 310,
    height: 310,
    borderRadius: 155,
    backgroundColor: colors.brandSoft,
    opacity: 0.82,
  },
  backgroundOrbSecondary: {
    top: undefined,
    right: undefined,
    bottom: -150,
    left: -140,
    width: 360,
    height: 360,
    backgroundColor: '#E8EEF7',
    opacity: 0.68,
  },
  content: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  logoLoader: {
    width: 190,
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoGlow: {
    position: 'absolute',
    width: 142,
    height: 142,
    borderRadius: 71,
    backgroundColor: colors.brand,
  },
  outerRing: {
    position: 'absolute',
    width: 184,
    height: 184,
    borderWidth: 3,
    borderRadius: 92,
    borderColor: 'rgba(6, 130, 74, 0.13)',
    borderTopColor: colors.brand,
    borderRightColor: colors.brand,
  },
  innerRing: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderWidth: 2,
    borderRadius: 79,
    borderColor: 'rgba(24, 39, 65, 0.1)',
    borderBottomColor: colors.text,
    borderLeftColor: colors.text,
  },
  logoPlate: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 64,
    backgroundColor: colors.white,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  },
  logo: {
    width: 94,
    height: 94,
  },
  orbitDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brand,
    shadowColor: colors.brand,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
  orbitDotTop: {
    top: 5,
    right: 43,
  },
  orbitDotBottom: {
    bottom: 7,
    left: 39,
    backgroundColor: colors.text,
  },
  brandName: {
    marginTop: 30,
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  tagline: {
    marginTop: 8,
    color: colors.textMuted,
    fontSize: 15,
    letterSpacing: 0.15,
  },
  progressTrack: {
    width: 168,
    height: 4,
    marginTop: 34,
    overflow: 'hidden',
    borderRadius: 2,
    backgroundColor: 'rgba(6, 130, 74, 0.14)',
  },
  progressGlow: {
    width: 82,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.brand,
    shadowColor: colors.brand,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 2,
  },
  loadingLabel: {
    marginTop: 12,
    color: colors.textMuted,
    fontSize: 12,
    letterSpacing: 0.4,
  },
});
