import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Text } from '@/components/ui/Kit';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { colors, typeScale } from '@/theme/tokens';
import { apiClient } from '@/services/apiClient';
import { getAmenities, getPropertyCategories } from '@/features/properties/propertyService';
import { emptyFilters, purposes, sorts, validate, type Filters } from './model';
import { useSearch } from './queries';

export function Chip({
  label,
  active = false,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 13,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: active ? colors.brand : colors.border,
        backgroundColor: active ? colors.brandSoft : 'white',
      }}
    >
      <Text style={{ fontWeight: '700', color: active ? colors.brandDark : colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}
const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
const title = { fontWeight: '800', fontSize: 16, color: colors.text } as const;
function Form({ close }: { close: () => void }) {
  const { filters, apply, bounds, setBounds } = useSearch();
  const [draft, set] = useState(filters);
  const change = (patch: Partial<Filters>) => set((old) => ({ ...old, ...patch }));
  const categories = useQuery({ queryKey: ['categories'], queryFn: getPropertyCategories });
  const amenities = useQuery({ queryKey: ['amenities'], queryFn: getAmenities });
  const cities = useQuery({
    queryKey: ['cities', draft.state],
    enabled: draft.state.length === 2,
    queryFn: ({ signal }) =>
      apiClient.get<{ data: { cities: { name: string }[] } }>(
        '/properties/locations/cities?state=' + draft.state,
        { auth: false, signal },
      ),
  });
  function submit() {
    const error = validate(draft);
    if (error) return Alert.alert('Revise os filtros', error);
    const sameLocation =
      draft.state === filters.state &&
      draft.city.trim() === filters.city &&
      draft.neighborhood.trim() === filters.neighborhood;
    apply({
      ...draft,
      q: draft.q.trim(),
      city: draft.city.trim(),
      neighborhood: draft.neighborhood.trim(),
    });
    if (sameLocation && draft !== emptyFilters) setBounds(bounds);
    close();
  }
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{
        height: '91%',
        marginTop: 'auto',
        backgroundColor: colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
      }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={{ ...row, padding: 14, justifyContent: 'space-between', alignItems: 'center' }}
        >
          <Text style={{ ...title, fontSize: typeScale.sheet }}>Filtros</Text>
          <Chip label="Cancelar" onPress={close} />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, gap: 14 }}
        >
          <TextField
            label="Palavra-chave"
            placeholder="Ex. varanda gourmet"
            maxLength={160}
            value={draft.q}
            onChangeText={(q) => change({ q })}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 74 }}>
              <TextField
                label="UF"
                autoCapitalize="characters"
                maxLength={2}
                value={draft.state}
                onChangeText={(v) => change({ state: v.toUpperCase().replace(/[^A-Z]/g, '') })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextField
                label="Cidade"
                maxLength={120}
                value={draft.city}
                onChangeText={(city) => change({ city })}
              />
            </View>
          </View>
          {cities.data && (
            <ScrollView
              horizontal
              contentContainerStyle={{ gap: 8 }}
              keyboardShouldPersistTaps="handled"
            >
              {cities.data.data.cities
                .filter((c) => c.name.toLowerCase().includes(draft.city.toLowerCase()))
                .slice(0, 30)
                .map(({ name }) => (
                  <Chip
                    key={name}
                    label={name}
                    active={name === draft.city}
                    onPress={() => change({ city: name })}
                  />
                ))}
            </ScrollView>
          )}
          <TextField
            label="Bairro"
            maxLength={120}
            value={draft.neighborhood}
            onChangeText={(neighborhood) => change({ neighborhood })}
          />
          <Text style={title}>Finalidade</Text>
          <View style={row}>
            {(Object.keys(purposes) as (keyof typeof purposes)[]).map((k) => (
              <Chip
                key={k}
                label={purposes[k]}
                active={draft.purpose === k}
                onPress={() => change({ purpose: draft.purpose === k ? '' : k })}
              />
            ))}
          </View>
          <Text style={title}>Tipo de imóvel</Text>
          <View style={row}>
            {categories.data?.data.map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                active={draft.category_id === String(c.id)}
                onPress={() =>
                  change({
                    category_id: draft.category_id === String(c.id) ? '' : String(c.id),
                  })
                }
              />
            ))}
          </View>
          {categories.isError && (
            <Chip label="Recarregar categorias" onPress={() => void categories.refetch()} />
          )}
          {(['price', 'area'] as const).map((k) => (
            <View key={k} style={{ gap: 8 }}>
              <Text style={title}>{k === 'price' ? 'Preço (R$)' : 'Área útil (m²)'}</Text>
              <View style={row}>
                {(['min', 'max'] as const).map((side) => {
                  const key = `${side}_${k}` as const;
                  return (
                    <View key={key} style={{ flex: 1 }}>
                      <TextField
                        label={side === 'min' ? 'Mínimo' : 'Máximo'}
                        keyboardType="decimal-pad"
                        maxLength={14}
                        value={draft[key]}
                        onChangeText={(v) => change({ [key]: v.replace('.', ',').trim() })}
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
          {(['bedrooms_min', 'bathrooms_min', 'parking_spaces_min'] as const).map((k, i) => (
            <View key={k} style={{ gap: 8 }}>
              <Text style={title}>{['Quartos', 'Banheiros', 'Vagas'][i]}</Text>
              <View style={row}>
                {['1', '2', '3', '4', '5'].map((v) => (
                  <Chip
                    key={v}
                    label={v + '+'}
                    active={draft[k] === v}
                    onPress={() => change({ [k]: draft[k] === v ? '' : v })}
                  />
                ))}
              </View>
            </View>
          ))}
          <Chip
            label="Somente com fotos"
            active={draft.has_photos}
            onPress={() => change({ has_photos: !draft.has_photos })}
          />
          <Text style={title}>Comodidades</Text>
          <View style={row}>
            {amenities.data?.data.map((a) => {
              const active = draft.amenity_ids.includes(a.id);
              return (
                <Chip
                  key={a.id}
                  label={a.name}
                  active={active}
                  onPress={() =>
                    change({
                      amenity_ids: active
                        ? draft.amenity_ids.filter((id) => id !== a.id)
                        : [...draft.amenity_ids, a.id],
                    })
                  }
                />
              );
            })}
          </View>
          {amenities.isError && (
            <Chip label="Recarregar comodidades" onPress={() => void amenities.refetch()} />
          )}
          <Text style={title}>Ordenar por</Text>
          <View style={row}>
            {(Object.keys(sorts) as (keyof typeof sorts)[]).map((sort) => (
              <Chip
                key={sort}
                label={sorts[sort]}
                active={draft.sort === sort}
                onPress={() => change({ sort })}
              />
            ))}
          </View>
        </ScrollView>
        <View style={{ ...row, padding: 12 }}>
          <Button label="Limpar" variant="secondary" onPress={() => set(emptyFilters)} />
          <Button label="Aplicar filtros" style={{ flex: 1 }} onPress={submit} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function FilterButton() {
  const [open, setOpen] = useState(false);
  const filters = useSearch((s) => s.filters);
  const count = Object.entries(filters).filter(([k, v]) =>
    Array.isArray(v) ? v.length > 0 : v !== emptyFilters[k as keyof Filters],
  ).length;
  return (
    <>
      <Chip
        label={count ? 'Filtros (' + count + ')' : 'Filtros'}
        active={!!count}
        onPress={() => setOpen(true)}
      />
      {open && (
        <Modal transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <View style={{ flex: 1, backgroundColor: '#15233b66' }}>
            <Pressable
              accessibilityLabel="Cancelar filtros"
              onPress={() => setOpen(false)}
              style={{ flex: 1 }}
            />
            <Form close={() => setOpen(false)} />
          </View>
        </Modal>
      )}
    </>
  );
}
