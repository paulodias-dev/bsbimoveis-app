import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyFilters,
  validate,
  searchUrl,
  nextPage,
  point,
  groups,
  uniqueProperties,
  toggle,
  unitPrice,
  listingRequest,
} from '../src/features/discovery/model.ts';
const region = { latitude: -15, longitude: -48, latitudeDelta: 2, longitudeDelta: 4 };
const params = (f = {}, area) =>
  new URL(searchUrl({ ...emptyFilters, ...f }, 2, area), 'https://example.org').searchParams;
test('busca vazia não envia restrições', () => {
  assert.deepEqual(Object.fromEntries(params()), {
    view: 'card',
    page: '2',
    per_page: '20',
    sort: 'relevance',
  });
});
test('acentos, caracteres reservados e filtros do contrato Laravel', () => {
  const f = {
    q: '  A & B  ',
    state: 'DF',
    city: 'Brasília',
    neighborhood: 'Asa Sul',
    category_id: '7',
    purpose: 'seasonal',
    bedrooms_min: '2',
    bathrooms_min: '1',
    parking_spaces_min: '3',
    sort: 'price_asc',
    has_photos: true,
    amenity_ids: [9, 12],
    min_price: '0',
    max_price: '900,50',
    min_area: '42,5',
    max_area: '60',
  };
  const p = params(f);
  assert.deepEqual(p.getAll('amenity_ids[]'), ['9', '12']);
  assert.equal(p.get('q'), 'A & B');
  assert.equal(p.get('has_photos'), '1');
  for (const k of [
    'city',
    'state',
    'purpose',
    'neighborhood',
    'category_id',
    'bedrooms_min',
    'bathrooms_min',
    'parking_spaces_min',
    'sort',
    'min_price',
    'max_price',
    'min_area',
    'max_area',
  ])
    assert.equal(p.get(k), f[k].replace(',', '.'));
});
test('rejeita intervalos invertidos, UF parcial, negativos e decimais inválidos', () => {
  for (const f of [
    { min_price: '11', max_price: '10' },
    { min_area: '1,1', max_area: '1' },
    { state: 'S' },
    { min_price: '-1' },
    { min_area: '1,2,3' },
  ])
    assert.ok(validate({ ...emptyFilters, ...f }));
  assert.equal(validate({ ...emptyFilters, min_area: '0', max_area: '0' }), null);
});
test('mesmos filtros em lista e mapa e quatro limites geográficos', () => {
  const f = { purpose: 'rent', amenity_ids: [1, 2], min_price: '30' };
  const p = params(f, region);
  for (const k of params(f).keys()) assert.deepEqual(p.getAll(k), params(f).getAll(k));
  assert.deepEqual(
    ['sw_lat', 'sw_lng', 'ne_lat', 'ne_lng'].map((k) => Number(p.get(k))),
    [-16, -50, -14, -46],
  );
});
test('limites não excedem latitude e longitude válidas', () => {
  const p = params({}, { ...region, latitude: 90, longitude: -180 });
  assert.equal(+p.get('ne_lat'), 90);
  assert.equal(+p.get('sw_lng'), -180);
});
test('mapa aceita strings decimais e descarta coordenadas ausentes ou inválidas', () => {
  assert.deepEqual(point({ latitude: '-12.1', longitude: '0' }), {
    latitude: -12.1,
    longitude: 0,
  });
  for (const latitude of [null, undefined, NaN, 91, '', ' '])
    assert.equal(point({ latitude, longitude: 0 }), null);
  assert.equal(point({ latitude: 10, longitude: -181 }), null);
});
test('agrupamento conserva dois imóveis no mesmo endereço', () => {
  const item = { id: 1, latitude: -15, longitude: -48 };
  const result = groups([item, { ...item, id: 2 }, { ...item, id: 3, latitude: -14 }], region);
  assert.deepEqual(
    result.map((g) => g.items.map((p) => p.id)),
    [[1, 2], [3]],
  );
});
test('paginação termina na última página e não duplica anúncios', () => {
  assert.equal(nextPage({ meta: { current_page: 1, last_page: 2 } }), 2);
  assert.equal(nextPage({ meta: { current_page: 2, last_page: 2 } }), undefined);
  assert.deepEqual(
    uniqueProperties([{ data: [{ id: 1 }] }, { data: [{ id: 1 }, { id: 2 }] }]),
    [{ id: 1 }, { id: 2 }],
  );
});
test('comparação alterna sem duplicar e limita a três', () => {
  const ids = [1, 2, 3];
  assert.equal(toggle(ids, 4), ids);
  assert.deepEqual(toggle(ids, 2), [1, 3]);
  assert.deepEqual(toggle([1, 3], 4), [1, 3, 4]);
});
test('valor do m² respeita finalidade, área útil e ausência de preço', () => {
  const p = { area_useful: 10, price_sale: 1000, price_rent: 200, price_seasonal_daily: 50 };
  assert.deepEqual(
    ['sale', 'rent', 'seasonal'].map((purpose) => unitPrice({ ...p, purpose })),
    [100, 20, 5],
  );
  assert.equal(unitPrice({ ...p, purpose: 'sale', area_useful: 0 }), null);
  assert.equal(unitPrice({ ...p, purpose: 'sale', price_sale: null }), null);
});
test('favoritos isolados por conta e desabilitados para visitante', () => {
  const a = listingRequest('favorites', 1),
    b = listingRequest('favorites', 2);
  assert.notDeepEqual(a.queryKey, b.queryKey);
  assert.equal(a.url(2), '/me/favorites?page=2');
  assert.equal(a.enabled, true);
  assert.equal(a.auth, true);
  assert.equal(listingRequest('favorites', null).enabled, false);
  assert.equal(listingRequest('results', null).auth, false);
  assert.equal(listingRequest('results', 1).auth, true);
});

test('área selecionada restringe a lista sem afetar os favoritos', () => {
  const a = listingRequest('map', 1, emptyFilters, region);
  const b = listingRequest('results', 1, emptyFilters, region);
  assert.equal(a.url(1).replace('per_page=60', 'per_page=20'), b.url(1));
  assert.notDeepEqual(b.queryKey, listingRequest('results', 1).queryKey);
  assert.equal(
    listingRequest('favorites', 1, emptyFilters, region).url(1),
    '/me/favorites?page=1',
  );
});
