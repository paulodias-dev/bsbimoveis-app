import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const STORAGE_KEY = 'bsb-imoveis-auth';

function accountStorageKeys(userId: number | null | undefined): string[] {
  if (!Number.isSafeInteger(userId) || !userId || userId <= 0) return [];

  return [
    `bsbimoveis:property-wizard:v2:${userId}`,
    `bsb:search:v1:${userId}`,
    `bsb:recent-searches:v1:${userId}`,
  ];
}

/** Remove dados locais vinculados a uma conta, sem apagar preferências do aparelho. */
export async function clearLocalAccountData(userId: number | null | undefined): Promise<void> {
  const keys = accountStorageKeys(userId);
  if (keys.length) await AsyncStorage.multiRemove(keys);
}

export async function readSecureSession<T>(): Promise<T | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? await AsyncStorage.getItem(STORAGE_KEY)
        : await SecureStore.getItemAsync(STORAGE_KEY);

    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeSession(value: unknown | null): Promise<void> {
  if (value === null) {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } else {
      await SecureStore.deleteItemAsync(STORAGE_KEY);
    }
    return;
  }

  const serialized = JSON.stringify(value);

  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(STORAGE_KEY, serialized);
  } else {
    await SecureStore.setItemAsync(STORAGE_KEY, serialized, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }
}

// A remoção da sessão deve ficar depois de qualquer gravação já iniciada.
let queue = Promise.resolve();
export function writeSecureSession(value: unknown | null) {
  const pending = queue.then(() => writeSession(value));
  queue = pending.catch(() => undefined);
  return pending;
}
