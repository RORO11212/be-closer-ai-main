import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ConfigDocId } from './schemas';

const CACHE_PREFIX = 'contentConfigs';
const VERSION_MAP_KEY = `${CACHE_PREFIX}:versionMap`;

export async function getCachedConfig<T>(docId: ConfigDocId): Promise<{ data: T; version: number } | null> {
  try {
    const versionMap = await getVersionMap();
    const version = versionMap[docId];
    if (version == null) return null;

    const key = `${CACHE_PREFIX}:${docId}:v${version}`;
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return { data: JSON.parse(raw) as T, version };
  } catch {
    return null;
  }
}

export async function setCachedConfig(docId: ConfigDocId, data: unknown, version: number): Promise<void> {
  try {
    const key = `${CACHE_PREFIX}:${docId}:v${version}`;
    await AsyncStorage.setItem(key, JSON.stringify(data));
    const versionMap = await getVersionMap();
    const oldVersion = versionMap[docId];
    versionMap[docId] = version;
    await AsyncStorage.setItem(VERSION_MAP_KEY, JSON.stringify(versionMap));
    if (oldVersion != null && oldVersion !== version) {
      const oldKey = `${CACHE_PREFIX}:${docId}:v${oldVersion}`;
      await AsyncStorage.removeItem(oldKey);
    }
  } catch {}
}

export async function getVersionMap(): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(VERSION_MAP_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export async function clearContentCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const contentKeys = keys.filter((k: string) => k.startsWith(CACHE_PREFIX));
    if (contentKeys.length > 0) {
      await AsyncStorage.multiRemove(contentKeys);
    }
  } catch {}
}
