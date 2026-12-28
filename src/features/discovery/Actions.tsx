import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { Text } from '@/components/ui/Kit';
import { Alert, Pressable, View } from 'react-native';
import { create } from 'zustand';
import { apiClient } from '@/services/apiClient';
import { colors } from '@/theme/tokens';
import { getErrorMessage } from '@/utils/format';
import { useScope } from './queries';
import { toggle } from './model';

const useSelection = create<{ owner: number | null; ids: number[] }>(() => ({
  owner: null,
  ids: [],
}));
const none: number[] = [];
export function useCompared() {
  const owner = useScope();
  return useSelection((s) => (s.owner === owner ? s.ids : none));
}
export function clearComparison() {
  useSelection.setState({ ids: [] });
}
export function removeComparison(id: number) {
  useSelection.setState((s) => ({ ids: s.ids.filter((i) => i !== id) }));
}
export function CompareLink() {
  const ids = useCompared();
  return ids.length ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/comparar')}
      style={{
        backgroundColor: colors.mapMarker,
        borderRadius: 14,
        padding: 12,
        alignItems: 'center',
      }}
    >
      <Text style={{ color: 'white', fontWeight: '800' }}>Ver comparação ({ids.length}/3)</Text>
    </Pressable>
  ) : null;
}
export function Actions({
  property,
  only,
}: {
  only?: 'heart' | 'compare';
  property: { id: number; is_favorited: boolean };
}) {
  const path = usePathname();
  const { id, is_favorited: saved } = property;
  const owner = useScope(),
    ids = useCompared(),
    client = useQueryClient();
  const selected = ids.includes(id);
  const mutationKey = ['favorite', owner, id];
  const busy = useIsMutating({ mutationKey }) > 0;
  const mutation = useMutation({
    mutationKey,
    mutationFn: async () => {
      const path = '/properties/' + id + '/favorite';
      if (saved) await apiClient.delete(path);
      else await apiClient.post(path);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['discovery', owner] }),
    onError: (e) => Alert.alert('Falha ao atualizar favoritos', getErrorMessage(e)),
  });
  function compare() {
    const next = toggle(ids, id);
    if (next === ids) {
      Alert.alert('Limite de três imóveis', 'Remova um imóvel para incluir outro.');
      return;
    }
    useSelection.setState({ owner, ids: next });
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-evenly',
        borderTopWidth: only ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      {(
        [
          [
            'Salvar',
            saved,
            saved ? 'heart' : 'heart-outline',
            () => {
              if (owner === null)
                router.push({ pathname: '/entrar', params: { returnTo: path } });
              else if (!client.isMutating({ mutationKey })) mutation.mutate();
            },
          ],
          ['Comparar', selected, 'git-compare-outline', compare],
        ] as const
      )
        .filter(
          ([label]) => !only || (only === 'heart' ? label === 'Salvar' : label === 'Comparar'),
        )
        .map(([label, active, icon, press]) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={
              label === 'Salvar'
                ? saved
                  ? 'Remover dos favoritos'
                  : 'Salvar nos favoritos'
                : selected
                  ? 'Remover da comparação'
                  : 'Comparar imóvel'
            }
            accessibilityState={{ selected: active }}
            disabled={label === 'Salvar' && busy}
            onPress={press}
            style={{
              minHeight: 44,
              minWidth: 44,
              justifyContent: 'center',
              backgroundColor: only === 'heart' ? 'white' : undefined,
              borderRadius: 22,
              paddingHorizontal: 6,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
            }}
          >
            <Ionicons
              name={icon}
              size={only === 'heart' ? 24 : 19}
              color={active ? colors.brand : colors.text}
            />
            {only !== 'heart' && (
              <Text
                style={{ fontWeight: '700', color: active ? colors.brandDark : colors.text }}
              >
                {label === 'Salvar'
                  ? busy
                    ? 'Aguarde…'
                    : saved
                      ? 'Salvo'
                      : label
                  : selected
                    ? 'Remover'
                    : label}
              </Text>
            )}
          </Pressable>
        ))}
    </View>
  );
}
