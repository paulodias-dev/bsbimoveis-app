import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyFilters, searchUrl } from '../src/features/discovery/model.ts';
import {
  filterTags,
  hasRestrictions,
  normalizeSearch,
  rememberEntry,
} from '../src/features/discovery/searchUi.ts';

const bounds = { latitude: -15, longitude: -48, latitudeDelta: 1, longitudeDelta: 2 };
test('ordenação não aparece como filtro ativo', () => {
  const f = { ...emptyFilters, sort: 'price_asc' };
  assert.equal(hasRestrictions(f), false);
  assert.deepEqual(filterTags(f), []);
});
test('etiquetas removem somente o critério escolhido', () => {
  const f = {
    ...emptyFilters,
    q: 'varanda',
    city: 'Brasília',
    state: 'DF',
    purpose: 'sale',
    category_id: '2',
    min_price: '100',
    max_price: '500',
    amenity_ids: [1, 2],
  };
  const tags = filterTags(f, bounds, 'Apartamento', { 1: 'Piscina', 2: 'Elevador' });
  assert.equal(tags.find((t) => t.key === 'category').label, 'Apartamento');
  assert.deepEqual(tags.find((t) => t.key === 'location').remove, {
    city: '',
    state: '',
    neighborhood: '',
  });
  assert.deepEqual(tags.find((t) => t.key === 'price').remove, {
    min_price: '',
    max_price: '',
  });
  assert.deepEqual(tags.find((t) => t.key === 'amenity-1').remove.amenity_ids, [2]);
  assert.ok(tags.some((t) => t.key === 'bounds'));
  assert.equal(f.amenity_ids.length, 2);
});
test('área e localização contam como restrições independentes', () => {
  assert.equal(hasRestrictions(emptyFilters, bounds), true);
  const tags = filterTags({ ...emptyFilters, neighborhood: 'Asa Sul' }, bounds);
  assert.deepEqual(
    tags.map((t) => t.key),
    ['location', 'bounds'],
  );
});
test('histórico mantém oito buscas completas e move repetidas ao início', () => {
  const entries = Array.from({ length: 8 }, (_, i) => ({
    filters: { ...emptyFilters, q: 'Busca ' + i },
  }));
  const next = rememberEntry(entries, entries[4]);
  assert.equal(next.length, 8);
  assert.equal(next[0].filters.q, 'Busca 4');
  assert.equal(new Set(next.map((e) => e.filters.q)).size, 8);
  assert.equal(rememberEntry(next, { filters: emptyFilters, bounds })[0].bounds, bounds);
});
test('texto é normalizado e limitado ao contrato da API', () => {
  assert.equal(normalizeSearch('  Asa   Sul  '), 'Asa Sul');
  assert.equal(normalizeSearch('a'.repeat(200)).length, 160);
});
test('filtros removidos continuam compatíveis com a consulta da lista e do mapa', () => {
  const f = { ...emptyFilters, city: 'Brasília', max_price: '500' };
  const tag = filterTags(f, bounds).find((t) => t.key === 'price');
  const params = new URL(searchUrl({ ...f, ...tag.remove }, 1, bounds), 'https://example.org')
    .searchParams;
  assert.equal(params.get('city'), 'Brasília');
  assert.equal(params.has('max_price'), false);
  assert.equal(params.has('sw_lat'), true);
});
