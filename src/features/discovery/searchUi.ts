import { emptyFilters, purposes, type Filters, type Viewport } from './model.ts';
import { formatCurrencyValueBR } from '../../utils/brCurrency.ts';

export type FilterTag = { key: string; label: string; remove: Partial<Filters> };
export function filterTags(
  f: Filters,
  bounds?: Viewport,
  category?: string,
  amenities: Record<number, string> = {},
): FilterTag[] {
  const tags: FilterTag[] = [];
  const add = (key: string, label: string, remove: Partial<Filters>) =>
    tags.push({ key, label, remove });
  if (f.q) add('q', f.q, { q: '' });
  if (f.purpose) add('purpose', purposes[f.purpose], { purpose: '' });
  if (f.city || f.state || f.neighborhood)
    add('location', [f.neighborhood, f.city, f.state].filter(Boolean).join(', '), {
      city: '',
      state: '',
      neighborhood: '',
    });
  if (f.category_id) add('category', category || 'Tipo de imóvel', { category_id: '' });
  for (const kind of ['price', 'area'] as const) {
    const min = f[`min_${kind}`],
      max = f[`max_${kind}`];
    if (!min && !max) continue;
    const unit = kind === 'price' ? 'R$' : 'm²';
    const formattedMin = kind === 'price' ? formatCurrencyValueBR(min) : min;
    const formattedMax = kind === 'price' ? formatCurrencyValueBR(max) : max;
    const value = min && max
      ? formattedMin + ' – ' + formattedMax
      : min
        ? 'A partir de ' + formattedMin
        : 'Até ' + formattedMax;
    add(
      kind,
      kind === 'price'
        ? value
        : value + ' ' + unit,
      { [`min_${kind}`]: '', [`max_${kind}`]: '' },
    );
  }
  for (const [key, label] of [
    ['bedrooms_min', 'quartos'],
    ['bathrooms_min', 'banheiros'],
    ['parking_spaces_min', 'vagas'],
  ] as const)
    if (f[key]) add(key, f[key] + '+ ' + label, { [key]: '' });
  if (f.has_photos) add('photos', 'Com fotos', { has_photos: false });
  for (const id of f.amenity_ids)
    add('amenity-' + id, amenities[id] || 'Comodidade', {
      amenity_ids: f.amenity_ids.filter((v) => v !== id),
    });
  if (bounds) add('bounds', 'Área do mapa', {});
  return tags;
}
export function hasRestrictions(f: Filters, bounds?: Viewport) {
  return (
    !!bounds ||
    Object.entries(f).some(
      ([k, v]) =>
        k !== 'sort' &&
        (Array.isArray(v) ? v.length > 0 : v !== emptyFilters[k as keyof Filters]),
    )
  );
}
export function normalizeSearch(value: string) {
  return value.trim().replace(/\s+/g, ' ').slice(0, 160);
}
export type SearchEntry = { filters: Filters; bounds?: Viewport };
export function rememberEntry(entries: SearchEntry[], entry: SearchEntry) {
  const id = JSON.stringify(entry);
  return [entry, ...entries.filter((e) => JSON.stringify(e) !== id)].slice(0, 8);
}
