import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, router } from 'expo-router';
import { useCallback } from 'react';
import { Text } from '@/components/ui/Kit';
import { View, Alert } from 'react-native';
import { Chip } from '@/features/discovery/Filters';
import { useScope, useSearch } from '@/features/discovery/queries';
import { searchUrl, type Filters, type Viewport, purposes } from '@/features/discovery/model';
import { apiClient } from '@/services/apiClient';
import { newIds, searchKey } from './model';
import type { PaginatedResponse, Property } from '@/types/api';

interface Watch {
  filters: Filters;
  bounds?: Viewport;
  seen: number[];
  name: string;
}
const url = (filters: Filters, bounds?: Viewport) =>
  searchUrl({ ...filters, sort: 'newest' }, 1, bounds, 20);
async function latest(path: string, signal?: AbortSignal) {
  const r = await apiClient.get<PaginatedResponse<Property>>(path, { auth: false, signal });
  return r.data.map((p) => p.id);
}
export function SavedSearch({ manage = false }: { manage?: boolean }) {
  const owner = useScope(),
    client = useQueryClient();
  const { filters, bounds, apply, setBounds } = useSearch();
  const key = ['saved-search', owner];
  const stored = useQuery({
    queryKey: key,
    enabled: !!owner,
    queryFn: async () => {
      const raw = await AsyncStorage.getItem(searchKey(owner!));
      return raw ? (JSON.parse(raw) as Watch) : null;
    },
  });
  const watch = stored.data;
  const path = watch ? url(watch.filters, watch.bounds) : '';
  const current = useQuery({
    queryKey: ['matches', owner, path],
    enabled: !!path && manage,
    queryFn: ({ signal }) => latest(path, signal),
  });
  useFocusEffect(
    useCallback(() => {
      if (manage && path) void client.invalidateQueries({ queryKey: ['matches', owner, path] });
    }, [owner, path, manage, client]),
  );
  const save = useMutation({
    mutationFn: async (action: 'save' | 'seen' | 'remove') => {
      if (!owner) throw new Error('Entre para salvar a busca.');
      if (action === 'seen' && (!watch || !current.data))
        throw new Error('Busca indisponível.');
      if (action === 'remove') {
        await AsyncStorage.removeItem(searchKey(owner));
        return null;
      }
      const name =
        [
          filters.q,
          filters.neighborhood,
          filters.city,
          filters.state,
          filters.purpose && purposes[filters.purpose],
          bounds && 'Área do mapa',
        ]
          .filter(Boolean)
          .join(' · ') || 'Busca de imóveis';
      const data =
        action === 'seen' && watch && current.data
          ? { ...watch, seen: current.data }
          : { filters, bounds, name, seen: await latest(url(filters, bounds)) };
      await AsyncStorage.setItem(searchKey(owner), JSON.stringify(data));
      return data;
    },
    onSuccess: (data, action) => {
      client.setQueryData(key, data);
      if (action === 'save')
        Alert.alert(
          'Busca salva',
          'Abra Favoritos para conferir novos anúncios neste aparelho.',
        );
    },
    onError: (e) => Alert.alert('Falha ao salvar', e.message),
  });
  if (stored.isError)
    return <Chip label="Recarregar busca salva" onPress={() => void stored.refetch()} />;
  if (!manage)
    return (
      <Chip
        label={save.isPending ? 'Salvando…' : 'Salvar busca'}
        onPress={() => {
          if (!owner)
            return router.push({ pathname: '/entrar', params: { returnTo: '/buscar' } });
          if (save.isPending || stored.isLoading) return;
          if (watch)
            Alert.alert(
              'Substituir busca salva?',
              'Você pode acompanhar uma busca neste aparelho por conta.',
              [
                { text: 'Cancelar' },
                { text: 'Substituir', onPress: () => save.mutate('save') },
              ],
            );
          else save.mutate('save');
        }}
      />
    );
  if (!watch) return null;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontWeight: '800' }}>Busca salva · {watch.name}</Text>
      <Text>
        {current.isError
          ? 'Não foi possível verificar novos anúncios.'
          : current.data
            ? newIds(current.data, watch.seen).length + ' novidades entre os 20 mais recentes'
            : 'Verificando novidades…'}
      </Text>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Chip
          label="Ver busca"
          onPress={() => {
            apply({ ...watch.filters, sort: 'newest' });
            setBounds(watch.bounds);
            if (current.data && !save.isPending) save.mutate('seen');
            router.navigate('/buscar');
          }}
        />
        <Chip
          label="Remover"
          onPress={() => {
            if (!save.isPending) save.mutate('remove');
          }}
        />
        {current.isError && <Chip label="Repetir" onPress={() => void current.refetch()} />}
      </View>
    </View>
  );
}
