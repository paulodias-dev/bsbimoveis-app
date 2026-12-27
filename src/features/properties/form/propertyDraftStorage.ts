import AsyncStorage from '@react-native-async-storage/async-storage';
import { draftKey, parseCursor, type Cursor } from '../portfolio';

export async function loadPropertyDraft(owner: number): Promise<Cursor | null> {
  const raw = await AsyncStorage.getItem(draftKey(owner));
  return parseCursor(raw);
}
export async function savePropertyDraft(owner: number, d: Cursor) {
  await AsyncStorage.setItem(draftKey(owner), JSON.stringify(d));
}
export async function clearPropertyDraft(owner: number, id: number) {
  if ((await loadPropertyDraft(owner))?.propertyId === id)
    await AsyncStorage.removeItem(draftKey(owner));
}
