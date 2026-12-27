import test from 'node:test';
import assert from 'node:assert/strict';
import {
  phoneBR,
  whatsapp,
  leadPayload,
  alertPayload,
  readPayload,
  filterLeads,
  normalizeCoupon,
  money,
  terminal,
  portalCheckout,
  ticket,
  searchKey,
  newIds,
  pendingOrder,
  retryKey,
  validateOrder,
} from '../src/features/commerce/model.ts';
test('telefone local com DDD 55 e telefone internacional', () => {
  assert.equal(phoneBR('55 99999-1111'), '55999991111');
  assert.equal(phoneBR('+55 61 99999-1111'), '61999991111');
  assert.equal(phoneBR('123'), '');
});
test('contato exige mensagem e usa telefone local', () => {
  assert.throws(() => leadPayload('Ana', '61999991111', 'Oi'));
  assert.deepEqual(leadPayload(' Ana ', '+55 61 99999-1111', ' Quero visitar '), {
    name: 'Ana',
    phone: '61999991111',
    message: 'Quero visitar',
  });
});
test('restringe redirecionamento ao WhatsApp', () => {
  assert.equal(whatsapp('https://wa.me.evil.test/61999991111'), null);
  assert.equal(
    whatsapp('https://wa.me/61999991111?text=Oi'),
    'https://wa.me/5561999991111?text=Oi',
  );
});
test('alerta exige consentimento explícito e e-mail', () => {
  assert.throws(() => alertPayload('Ana', 'a@example.org', false));
  assert.throws(() => alertPayload('Ana', 'a@@example.org', true));
  assert.equal(alertPayload('Ana', 'a@example.org', true).notification_channel, 'email');
});
test('nunca envia seleção vazia que marcaria toda a caixa', () => {
  assert.throws(() => readPayload([]));
  assert.throws(() => readPayload([0, -1, NaN]));
  assert.deepEqual(readPayload([2, 2, 1]), { ids: [2, 1] });
});
test('filtra não lidos e aceita imóvel excluído', () => {
  const rows = [
    { name: 'Bia', property: null, read_at: '2026' },
    { name: 'Ana', property: { title: 'Casa' } },
  ];
  assert.deepEqual(filterLeads(rows, 'casa', true), [rows[1]]);
  assert.deepEqual(filterLeads(rows, 'bia', true), []);
});
test('isola busca por conta e deduplica novidades', () => {
  assert.notEqual(searchKey(11), searchKey(1));
  assert.deepEqual(newIds([3, 3, 2], [2, 1]), [3]);
});
test('normaliza cupom e preserva centavos', () => {
  assert.equal(normalizeCoupon(' bSb 123 '), 'BSB123');
  assert.match(money('19.90'), /19,90$/);
});
test('checkout por plano somente em HTTPS sem credenciais', () => {
  assert.throws(() => portalCheckout('http://portal.test', 2));
  assert.throws(() => portalCheckout('https://portal.test', 0));
  assert.equal(
    portalCheckout('https://portal.test/?token=x', 2),
    'https://portal.test/painel/assinatura?plan=2',
  );
});
test('ticket exige domínio Mercado Pago e HTTPS', () => {
  for (const url of [
    'http://mercadopago.com',
    'https://mercadopago.com.bad.example',
    'javascript:alert(1)',
    'https://user@mercadopago.com',
  ])
    assert.equal(ticket(url), null);
  const url = 'https://www.mercadopago.com.br/test';
  assert.equal(ticket(url), url);
});
test('recusa pedido trocado ou de outro imóvel', () => {
  assert.throws(() => validateOrder({ id: 3 }, 4));
  assert.throws(() => validateOrder({ id: 3, property_id: 12 }, 3, 13));
  validateOrder({ id: 3, property_id: 12 }, 3, 12);
});
test('pedido pendente bloqueia nova compra e crédito aplicado não bloqueia', () => {
  assert.equal(
    pendingOrder([
      { order_id: null, status: 'applied' },
      { order_id: 5, status: 'approved' },
    ]),
    null,
  );
  assert.equal(pendingOrder([{ order_id: 4, status: 'pending' }]), 4);
  for (const status of ['approved', 'refunded', 'rejected']) assert.ok(terminal(status));
  assert.equal(terminal('pending'), false);
});
test('repete chave na falha e separa crédito de oferta', () => {
  const keys = new Map();
  let n = 0;
  const next = () => String(++n);
  assert.equal(retryKey(keys, 'pix-3', next), retryKey(keys, 'pix-3', next));
  assert.equal(retryKey(keys, 'credit', next), '2');
  keys.delete('pix-3');
  assert.equal(retryKey(keys, 'pix-3', next), '3');
});
