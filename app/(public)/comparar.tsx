import { router } from 'expo-router';
import { Text } from '@/components/ui/Kit';
import { Image, ScrollView, View, useWindowDimensions } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/tokens';
import { clearComparison, removeComparison, useCompared } from '@/features/discovery/Actions';
import { useListing } from '@/features/discovery/queries';
import { unitPrice } from '@/features/discovery/model';
import { propertyPrice, propertyLocation, purposeLabel, formatCurrency } from '@/utils/format';

function Column({ id }: { id: number }) {
  const { width } = useWindowDimensions();
  const query = useListing(id),
    p = query.data?.data;
  const cellWidth = Math.max(150, (Math.min(width, 960) - 44) / 2);
  return (
    <View
      style={{
        width: cellWidth,
        gap: 10,
        padding: 10,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
      }}
    >
      <Button label="Remover" variant="secondary" onPress={() => removeComparison(id)} />
      {p ? (
        <>
          <View
            style={{
              height: 94,
              backgroundColor: colors.surfaceAlt,
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            {p.cover_photo?.url && (
              <Image source={{ uri: p.cover_photo.url }} style={{ flex: 1 }} />
            )}
          </View>
          <Text numberOfLines={2} style={{ height: 44, lineHeight: 21, fontWeight: '800' }}>
            {p.title}
          </Text>
          <Button
            label="Ver imóvel"
            onPress={() => router.push({ pathname: '/imoveis/[id]', params: { id } })}
          />
          {Object.entries({
            Finalidade: purposeLabel(p.purpose),
            Preço: propertyPrice(p),
            'Por m² útil': unitPrice(p) == null ? '—' : formatCurrency(unitPrice(p)),
            Categoria: p.category?.name,
            Localização: propertyLocation(p),
            'Área útil (m²)': p.area_useful,
            'Área total (m²)': p.area_total,
            Quartos: p.bedrooms,
            Banheiros: p.bathrooms,
            Vagas: p.parking_spaces,
            Condomínio: formatCurrency(p.condo_fee),
            IPTU: formatCurrency(p.iptu),
            Comodidades: p.amenities?.map((a) => a.name).join(', '),
          }).map(([k, v]) => (
            <View
              key={k}
              style={{
                minHeight: k === 'Localização' ? 88 : 62,
                borderTopWidth: 1,
                borderColor: colors.border,
                paddingTop: 6,
                gap: 3,
              }}
            >
              <Text style={{ fontSize: 12, color: colors.textMuted }}>{k}</Text>
              <Text style={{ fontWeight: '700', color: colors.text }}>
                {v == null || v === '' ? '—' : v}
              </Text>
            </View>
          ))}
        </>
      ) : (
        <>
          <Text>{query.isLoading ? 'Carregando…' : 'Imóvel indisponível'}</Text>
          {query.isError && (
            <Button label="Tentar de novo" onPress={() => void query.refetch()} />
          )}
        </>
      )}
    </View>
  );
}
export default function Compare() {
  const ids = useCompared();
  return (
    <Screen>
      <Button
        label={ids.length < 3 ? 'Escolher imóveis' : 'Voltar à busca'}
        onPress={() => router.navigate('/buscar')}
      />
      {ids.length > 0 ? (
        <>
          <ScrollView horizontal contentContainerStyle={{ gap: 12 }}>
            {ids.map((id) => (
              <Column key={id} id={id} />
            ))}
          </ScrollView>
          <Button label="Limpar comparação" variant="secondary" onPress={clearComparison} />
        </>
      ) : (
        <Text>Toque em Comparar nos anúncios para ver até três imóveis lado a lado.</Text>
      )}
    </Screen>
  );
}
