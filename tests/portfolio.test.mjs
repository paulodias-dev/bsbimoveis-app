import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allProperties,
  status,
  filterPortfolio,
  draftKey,
  owned,
  photoOrder,
} from '../src/features/properties/portfolio.ts';
import {
  propertyFormSchema,
  detailsStepSchema,
  defaultPropertyFormValues,
  buildDetailsPayload,
  buildAddressPayload,
  propertyToFormValues,
} from '../src/features/properties/form/schema.ts';
const valid = {
  ...defaultPropertyFormValues,
  category_id: '2',
  title: 'Casa com jardim',
  price_sale: '150000,25',
  area_useful: '78,50',
  area_total: '90',
  postal_code: '49000-000',
  state: 'se',
  city: 'Aracaju',
  neighborhood: 'Centro',
  address_line: 'Rua das Flores',
  address_complement: ' Bloco B ',
  latitude: '-10.91',
  longitude: '-37.04',
};
test('todos os imóveis, inclusive após página 1, sem duplicações', async () => {
  const calls = [];
  const result = await allProperties(
    async (page) => {
      calls.push(page);
      return {
        data: [{ id: page }, { id: page + 1 }],
        meta: { current_page: page, last_page: 3 },
      };
    },
    () => true,
  );
  assert.deepEqual(calls, [1, 2, 3]);
  assert.deepEqual(
    result.map((p) => p.id),
    [1, 2, 3, 4],
  );
});
test('interrompe carteira substituída durante troca de conta', async () => {
  let active = true;
  await assert.rejects(
    allProperties(
      async () => {
        active = false;
        return { data: [{ id: 8 }], meta: { current_page: 1, last_page: 1 } };
      },
      () => active,
    ),
    /substituída/,
  );
});
test('evita repetição infinita de página', async () => {
  await assert.rejects(
    allProperties(
      async () => ({ data: [], meta: { current_page: 1, last_page: 2 } }),
      () => true,
    ),
    /Paginação/,
  );
});
test('separa chaves por usuário e rejeita visitante', () => {
  assert.notEqual(draftKey(12), draftKey(13));
  for (const id of [null, undefined, 0, -1, NaN]) assert.throws(() => draftKey(id));
});
test('valida ID e proprietário mesmo para resposta autorizada', () => {
  const p = { id: 1, user_id: 8 };
  assert.ok(owned(p, 1, 8));
  assert.ok(!owned(p, 1, 9));
  assert.ok(!owned(p, 3, 8));
});
test('distingue aprovação oculta, publicação, pausa e recusa', () => {
  assert.equal(status({ publication_status: 'approved', is_published: false }), 'hidden');
  assert.equal(status({ publication_status: 'approved', is_published: true }), 'approved');
  for (const s of ['paused', 'draft', 'rejected', 'pending_review'])
    assert.equal(status({ publication_status: s }), s);
});
test('busca sem acentos com filtro de status e código', () => {
  const item = { id: 345, title: 'Lançamento em Brasília', publication_status: 'rejected' };
  assert.deepEqual(filterPortfolio([item], 'brasilia', 'rejected'), [item]);
  assert.deepEqual(filterPortfolio([item], '345', 'all'), [item]);
  assert.deepEqual(filterPortfolio([item], '', 'approved'), []);
});
test('troca a capa sem perder fotos nem alterar a lista original', () => {
  const photos = [
    { id: 1, sort_order: 3 },
    { id: 2, sort_order: 1 },
    { id: 3, sort_order: 2 },
  ];
  assert.deepEqual(photoOrder(photos, 1, 'cover'), [1, 2, 3]);
  assert.deepEqual(photoOrder(photos, 2, 1), [3, 2, 1]);
  assert.equal(photoOrder(photos, 2, -1), null);
  assert.equal(photoOrder(photos, 9, 'cover'), null);
  assert.equal(photos[0].id, 1);
});
test('aceita rascunho sem área, exige ambas para publicar e omite nulos no PATCH', () => {
  const d = { ...valid, area_useful: '', area_total: '' };
  assert.ok(detailsStepSchema.safeParse(d).success);
  assert.ok(!propertyFormSchema.safeParse(d).success);
  assert.ok(!('area_total' in buildDetailsPayload(d)));
  assert.ok(!('area_useful' in buildDetailsPayload(d)));
});
test('campos válidos e normalização do endereço', () => {
  assert.ok(propertyFormSchema.safeParse(valid).success);
  const addr = buildAddressPayload(valid);
  assert.equal(addr.state, 'SE');
  assert.equal(addr.postal_code, '49000000');
  assert.equal(addr.address_complement, 'Bloco B');
  assert.equal(addr.latitude, -10.91);
});
test('rejeita título curto, áreas inconsistentes, CEP, preços e contagens fora dos limites', () => {
  for (const patch of [
    { title: '1234567' },
    { title: 'a'.repeat(161) },
    { area_useful: '0' },
    { area_total: '70' },
    { postal_code: 'abcd49000000' },
    { state: '11' },
    { price_sale: '0' },
    { price_sale: '1e3' },
    { price_sale: '123.333' },
    { bedrooms: '256' },
    { bathrooms: '2.5' },
    { longitude: '181' },
    { latitude: '' },
  ])
    assert.equal(
      propertyFormSchema.safeParse({ ...valid, ...patch }).success,
      false,
      JSON.stringify(patch),
    );
});
test('preço respeita a finalidade e não mantém valores inativos', () => {
  assert.equal(buildDetailsPayload(valid).price_sale, 150000.25);
  const rent = buildDetailsPayload({ ...valid, purpose: 'rent', price_rent: '1200' });
  assert.equal(rent.price_sale, null);
  assert.equal(rent.price_rent, 1200);
  const daily = buildDetailsPayload({
    ...valid,
    purpose: 'seasonal',
    price_seasonal_daily: '99,90',
  });
  assert.equal(daily.price_seasonal_daily, 99.9);
  assert.equal(daily.price_rent, null);
});
test('não preenche coordenadas fictícias na criação nem na edição', () => {
  assert.equal(defaultPropertyFormValues.latitude, '');
  const d = propertyToFormValues({
    latitude: null,
    longitude: null,
    address_complement: 'Casa A',
  });
  assert.equal(d.longitude, '');
  assert.equal(d.address_complement, 'Casa A');
});

import { parseCursor } from '../src/features/properties/portfolio.ts';
test('ignora rascunhos corrompidos ou etapas inválidas e não restaura dados locais', () => {
  const cursor = { propertyId: 3, currentStep: 1, maxUnlockedStep: 2 };
  for (const raw of [
    null,
    '{',
    'null',
    JSON.stringify({ ...cursor, currentStep: 4 }),
    JSON.stringify({ ...cursor, propertyId: 0 }),
  ])
    assert.equal(parseCursor(raw), null);
  assert.deepEqual(
    parseCursor(JSON.stringify({ ...cursor, values: { title: 'obsoleto' } })),
    cursor,
  );
});
