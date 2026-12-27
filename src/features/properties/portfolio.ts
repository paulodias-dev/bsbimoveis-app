import type { Property, PaginatedResponse } from '@/types/api';

export const labels = {
  draft: 'Rascunho',
  pending_review: 'Em revisão',
  approved: 'Publicado',
  hidden: 'Oculto',
  paused: 'Pausado',
  rejected: 'Recusado',
};
export function status(p: Property) {
  return p.publication_status === 'approved' && !p.is_published
    ? 'hidden'
    : (p.publication_status ?? 'draft');
}
export function filterPortfolio(
  items: Property[],
  query: string,
  filter: keyof typeof labels | 'all',
) {
  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  const q = normalize(query);
  return items.filter(
    (p) =>
      (filter === 'all' || status(p) === filter) &&
      normalize(
        [p.id, p.title, p.category?.name, p.address_line, p.neighborhood, p.city, p.state].join(
          ' ',
        ),
      ).includes(q),
  );
}
export async function allProperties(
  load: (page: number) => Promise<PaginatedResponse<Property>>,
  current: () => boolean,
) {
  const items = new Map<number, Property>();
  for (let page = 1; current(); page++) {
    const { data, meta } = await load(page);
    if (!current()) break;
    if (
      meta.current_page !== page ||
      !Number.isSafeInteger(meta.last_page) ||
      meta.last_page < page
    )
      throw new Error('Paginação inesperada na carteira.');
    for (const p of data) items.set(p.id, p);
    if (page === meta.last_page) return [...items.values()];
  }
  throw new Error('Consulta substituída.');
}
export function draftKey(owner: number) {
  if (!Number.isSafeInteger(owner) || owner <= 0)
    throw new Error('Entre novamente para salvar o rascunho.');
  return 'bsbimoveis:property-wizard:v2:' + owner;
}
export function photoOrder(
  photos: Property['photos'],
  id: number,
  direction: -1 | 1 | 'cover',
) {
  const ids = [...photos]
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map((p) => p.id);
  const i = ids.indexOf(id),
    target = direction === 'cover' ? 0 : i + direction;
  if (i < 0 || target < 0 || target >= ids.length || target === i) return null;
  ids.splice(i, 1);
  ids.splice(target, 0, id);
  return ids;
}
export function owned(p: Property, id: number, owner: number) {
  return Number.isSafeInteger(id) && id > 0 && p.id === id && p.user_id === owner;
}

export interface Cursor {
  propertyId: number;
  currentStep: number;
  maxUnlockedStep: number;
}
export function parseCursor(raw: string | null): Cursor | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (
      Number.isSafeInteger(d.propertyId) &&
      d.propertyId > 0 &&
      Number.isInteger(d.currentStep) &&
      d.currentStep >= 0 &&
      Number.isInteger(d.maxUnlockedStep) &&
      d.maxUnlockedStep >= d.currentStep &&
      d.maxUnlockedStep <= 4
    )
      return {
        propertyId: d.propertyId,
        currentStep: d.currentStep,
        maxUnlockedStep: d.maxUnlockedStep,
      };
  } catch {}
  return null;
}
