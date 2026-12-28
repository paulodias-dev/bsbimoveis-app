import { PropertyCard } from '@/components/properties/PropertyCard';
import { useState } from 'react';
import { Gallery } from '@/components/properties/Gallery';
import { Sheet } from '@/components/ui/Kit';
import { labels, status } from '../../portfolio';
import { Text } from '@/components/ui/Kit';
import { StyleSheet, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { Property, PropertyCategory, PropertyPurpose } from '@/types/api';
import { colors, radius, spacing, typeScale } from '@/theme/tokens';

import type { PropertyFormValues } from '../schema';

interface ReviewStepProps {
  values: PropertyFormValues;
  property: Property;
  categories: PropertyCategory[];
}

function purposeLabel(purpose: PropertyPurpose): string {
  if (purpose === 'rent') return 'Aluguel';
  if (purpose === 'seasonal') return 'Temporada';
  return 'Venda';
}

export function ReviewStep({ values, property, categories }: ReviewStepProps) {
  const [preview, setPreview] = useState(false);
  const category = categories.find((item) => String(item.id) === values.category_id);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Prévia do anúncio</Text>
      <PropertyCard property={property} discovery={false} onPress={() => setPreview(true)} />
      {preview && (
        <Sheet title="Fotos do anúncio" close={() => setPreview(false)}>
          <Gallery photos={property.photos ?? []} />
        </Sheet>
      )}
      <View style={styles.statusRow}>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{labels[status(property)]}</Text>
        </View>
      </View>
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Resumo do anúncio</Text>
        <View style={styles.summaryGrid}>
          <Summary label="Finalidade" value={purposeLabel(values.purpose)} />
          <Summary label="Categoria" value={category?.name ?? 'Não selecionada'} />
          <Summary label="Quartos" value={values.bedrooms || '—'} />
          <Summary label="Banheiros" value={values.bathrooms || '—'} />
          <Summary label="Vagas" value={values.parking_spaces || '—'} />
          <Summary
            label="Área útil"
            value={values.area_useful ? `${values.area_useful} m²` : '—'}
          />
          <Summary label="Área total" value={values.area_total || '—'} />
          <Summary label="Comodidades" value={String(values.amenity_ids.length)} />
          <Summary label="Fotos" value={String(property.photos?.length ?? 0)} />
        </View>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Endereço</Text>
        <Text style={styles.description}>
          {[
            values.address_line,
            values.address_number,
            values.address_complement,
            values.neighborhood,
            values.city,
            values.state,
            values.postal_code,
          ]
            .filter(Boolean)
            .join(', ') || 'Endereço pendente'}
        </Text>
        <Text style={styles.sectionTitle}>Descrição</Text>
        <Text style={styles.description}>{values.description}</Text>
      </Card>

      <Card style={styles.notice}>
        <Text style={styles.noticeTitle}>Publicação sob revisão</Text>
        <Text style={styles.noticeText}>
          A publicação exige área útil, área total e uma foto. A disponibilidade do plano e a
          aprovação são confirmadas pelo portal.
        </Text>
        {property.photos.length === 0 ? (
          <Text style={styles.warning}>Adicione pelo menos uma foto para publicar.</Text>
        ) : null}
      </Card>
    </View>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },

  statusRow: { flexDirection: 'row' },
  statusBadge: {
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  statusText: { color: colors.brandDark, fontSize: 10, fontWeight: '900', letterSpacing: 0.6 },
  title: { color: colors.text, fontSize: typeScale.section, fontWeight: '700' },
  section: { gap: spacing.md },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '900' },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryItem: {
    width: '47%',
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    gap: spacing.xs,
  },
  summaryLabel: { color: colors.textMuted, fontSize: 11, textTransform: 'uppercase' },
  summaryValue: { color: colors.text, fontSize: 14, fontWeight: '800' },
  description: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  notice: { gap: spacing.sm, borderColor: '#FEC84B', backgroundColor: '#FFFAEB' },
  noticeTitle: { color: '#93370D', fontSize: 15, fontWeight: '900' },
  noticeText: { color: '#B54708', fontSize: 13, lineHeight: 19 },
  warning: { color: colors.danger, fontSize: 12, fontWeight: '700' },
});
