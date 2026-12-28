import type { ConfigContext, ExpoConfig } from 'expo/config';

function resolveGoogleAuthMode(value: string | undefined) {
  const normalized = value?.trim().toLowerCase();
  return normalized === 'authsession' || normalized === 'disabled' ? normalized : 'native';
}

const EAS_PROJECT_ID = 'f8ddfe5c-4d03-4ee2-a9e5-b8be0c81b790';

export default ({ config }: ConfigContext): ExpoConfig => {
  if (process.env.EAS_BUILD_PROFILE === 'production') {
    const { releaseIssues, assetIssues } = require('./scripts/release.cjs');
    const issues = [
      ...releaseIssues(process.env, process.env.EAS_BUILD_PLATFORM || 'all'),
      ...assetIssues(),
    ];
    if (issues.length) throw new Error(issues.join('\n'));
  }
  return {
    ...config,
    name: 'BSB Imóveis',
    slug: 'bsbimoveis-app',
    scheme: 'bsbimoveis',
    version: '0.1.0',
    icon: './assets/icon.png',
    orientation: 'portrait',

    ios: {
      userInterfaceStyle: 'light',
      supportsTablet: true,
      bundleIdentifier: 'br.com.bsbimoveis.app',
      config: {
        googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY,
      },
    },
    android: {
      adaptiveIcon: { foregroundImage: './assets/adaptive.png', backgroundColor: '#ffffff' },
      blockedPermissions: [
        'android.permission.RECORD_AUDIO',
        ...(process.env.EAS_BUILD_PROFILE === 'production'
          ? ['android.permission.SYSTEM_ALERT_WINDOW']
          : []),
        'android.permission.ACCESS_BACKGROUND_LOCATION',
      ],
      package: 'br.com.bsbimoveis.app',
      config: {
        googleMaps: {
          apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY,
        },
      },
    },
    web: {
      favicon: './assets/icon.png',
      bundler: 'metro',
    },
    plugins: [
      'expo-router',
      './plugins/withJitpackRepository',
      './plugins/withAndroidProguardRules',
      [
        'expo-splash-screen',
        { image: './assets/splash.png', imageWidth: 156, backgroundColor: '#ffffff' },
      ],
      [
        'react-native-maps',
        { androidGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY },
      ],
      ['expo-secure-store', { faceIDPermission: false }],
      ...(resolveGoogleAuthMode(process.env.EXPO_PUBLIC_GOOGLE_AUTH_MODE) === 'native' &&
      process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME
        ? [
            [
              '@react-native-google-signin/google-signin',
              {
                iosUrlScheme: process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME,
              },
            ] as const,
          ]
        : []),
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission: false,
          locationAlwaysPermission: false,
          motionUsagePermission: false,
          locationWhenInUsePermission:
            'A BSB Imóveis usa sua localização para mostrar imóveis próximos de você.',
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission:
            'A BSB Imóveis acessa suas fotos para adicionar imagens aos anúncios.',
          cameraPermission:
            'A BSB Imóveis acessa a câmera para fotografar os imóveis anunciados.',
          microphonePermission: false,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      eas: {
        projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID || EAS_PROJECT_ID,
      },
    },
  };
};
