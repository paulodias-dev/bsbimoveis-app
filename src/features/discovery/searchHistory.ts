import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useScope } from './queries';
import { rememberEntry, type SearchEntry } from './searchUi';
export type { SearchEntry } from './searchUi';

const key = (owner: number | null) => 'bsb:recent-searches:v1:' + (owner ?? 'guest');
export function entryLabel(entry: SearchEntry) {
  const f = entry.filters;
  return (
    [f.q, f.neighborhood, f.city, f.state, entry.bounds && 'Área do mapa']
      .filter(Boolean)
      .join(', ') || 'Busca de imóveis'
  );
}
export function useSearchHistory() {
  const owner = useScope();
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const cache = useRef<SearchEntry[]>([]);
  const generation = useRef(0);
  useEffect(() => {
    const current = ++generation.current;
    cache.current = [];
    setEntries([]);
    void AsyncStorage.getItem(key(owner))
      .then((raw) => {
        if (current !== generation.current || !raw) return;
        const parsed: unknown = JSON.parse(raw);
        if (
          Array.isArray(parsed) &&
          parsed.every((e) => e && typeof e.filters?.q === 'string')
        ) {
          cache.current = parsed.slice(0, 8);
          setEntries(cache.current);
        }
      })
      .catch(() => undefined);
    return () => {
      generation.current++;
    };
  }, [owner]);
  const save = useCallback(
    (entry: SearchEntry) => {
      const next = rememberEntry(cache.current, entry);
      cache.current = next;
      setEntries(next);
      void AsyncStorage.setItem(key(owner), JSON.stringify(next)).catch(() => undefined);
    },
    [owner],
  );
  const clear = useCallback(() => {
    generation.current++;
    cache.current = [];
    setEntries([]);
    void AsyncStorage.removeItem(key(owner)).catch(() => undefined);
  }, [owner]);
  return { entries, save, clear };
}
