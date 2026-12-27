import type { Property, PropertyPurpose, PaginationMeta } from '@/types/api';

export const sorts = {
  relevance: 'Relevância',
  newest: 'Recentes',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
  area_desc: 'Maior área',
};
export const purposes = { sale: 'Comprar', rent: 'Alugar', seasonal: 'Temporada' };
export const emptyFilters = {
  q: '',
  city: '',
  state: '',
  neighborhood: '',
  purpose: '' as PropertyPurpose | '',
  category_id: '',
  min_price: '',
  max_price: '',
  min_area: '',
  max_area: '',
  bedrooms_min: '',
  bathrooms_min: '',
  parking_spaces_min: '',
  has_photos: false,
  amenity_ids: [] as number[],
  sort: 'relevance' as keyof typeof sorts,
};
export type Filters = typeof emptyFilters;
export type Viewport = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};
export function validate(f: Filters) {
  if (f.state && !/^[A-Z]{2}$/.test(f.state)) return 'Informe uma UF com duas letras.';
  for (const kind of ['price', 'area'] as const) {
    const min = f[`min_${kind}`],
      max = f[`max_${kind}`];
    if ([min, max].some((v) => v && !/^\d+(,\d{1,2})?$/.test(v)))
      return 'Use números positivos e vírgula para decimais.';
    if (min && max && Number(min.replace(',', '.')) > Number(max.replace(',', '.')))
      return kind === 'price'
        ? 'O preço mínimo supera o máximo.'
        : 'A área mínima supera a máxima.';
  }
  return null;
}
export function searchUrl(f: Filters, page: number, region?: Viewport, size = 20) {
  const params = new URLSearchParams({
    view: 'card',
    page: String(page),
    per_page: String(size),
  });
  for (const [key, value] of Object.entries(f)) {
    if (Array.isArray(value))
      for (const id of value) params.append('amenity_ids[]', String(id));
    else if (typeof value === 'boolean') {
      if (value) params.set(key, '1');
    } else if (value.trim())
      params.set(key, /^(min|max)_/.test(key) ? value.replace(',', '.') : value.trim());
  }
  if (region) {
    const { latitude: y, longitude: x, latitudeDelta: h, longitudeDelta: w } = region;
    const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v)).toFixed(6);
    params.set('sw_lat', clamp(y - h / 2, 90));
    params.set('ne_lat', clamp(y + h / 2, 90));
    params.set('sw_lng', clamp(x - w / 2, 180));
    params.set('ne_lng', clamp(x + w / 2, 180));
  }
  return '/properties?' + params.toString();
}
export function nextPage({ meta }: { meta: PaginationMeta }) {
  return meta.current_page < meta.last_page ? meta.current_page + 1 : undefined;
}
export function uniqueProperties(pages: { data: Property[] }[]) {
  return [...new Map(pages.flatMap((p) => p.data).map((p) => [p.id, p])).values()];
}
export function point(p: Property) {
  const latitude = Number(p.latitude),
    longitude = Number(p.longitude);
  if (
    p.latitude == null ||
    p.longitude == null ||
    !String(p.latitude).trim() ||
    !String(p.longitude).trim() ||
    !(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)
  )
    return null;
  return { latitude, longitude };
}
export function groups(properties: Property[], region: Viewport) {
  const buckets = new Map<
    string,
    { coordinate: NonNullable<ReturnType<typeof point>>; items: Property[] }
  >();
  for (const p of properties) {
    const coordinate = point(p);
    if (!coordinate) continue;
    const key =
      Math.floor((coordinate.latitude / region.latitudeDelta) * 14) +
      ':' +
      Math.floor((coordinate.longitude / region.longitudeDelta) * 5);
    const bucket = buckets.get(key) ?? { coordinate, items: [] };
    bucket.items.push(p);
    buckets.set(key, bucket);
  }
  return [...buckets.values()];
}
export function toggle(ids: number[], id: number) {
  return ids.includes(id) ? ids.filter((i) => i !== id) : ids.length >= 3 ? ids : [...ids, id];
}
export function unitPrice(p: Property) {
  const price = Number(
    p.purpose === 'sale'
      ? p.price_sale
      : p.purpose === 'rent'
        ? p.price_rent
        : p.price_seasonal_daily,
  );
  const area = Number(p.area_useful);
  return area > 0 && price > 0 ? price / area : null;
}
export function listingRequest(
  kind: 'results' | 'map' | 'favorites' | 'recent',
  owner: number | null,
  filters = emptyFilters,
  region?: Viewport,
) {
  return {
    queryKey: ['discovery', owner, kind, filters, region] as const,
    enabled: kind !== 'favorites' || owner !== null,
    auth: owner !== null,
    url: (page: number) =>
      kind === 'favorites'
        ? '/me/favorites?page=' + page
        : searchUrl(filters, page, region, kind === 'map' ? 60 : kind === 'recent' ? 8 : 20),
  };
}
