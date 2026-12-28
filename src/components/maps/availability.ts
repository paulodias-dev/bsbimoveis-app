import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import { env } from '@/config/env';

export function propertyMapAvailable() {
  return (
    Platform.OS !== 'web' &&
    (Platform.OS !== 'android' || !!env.mapsAndroidKey || isRunningInExpoGo())
  );
}
