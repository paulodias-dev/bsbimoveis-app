import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrencyInputBR,
  formatCurrencyValueBR,
  parseCurrencyInputBR,
  parseCurrencyValueBR,
} from '../src/utils/brCurrency.ts';

test('aplica a máscara de moeda brasileira tratando os últimos dígitos como centavos', () => {
  assert.equal(formatCurrencyInputBR('5'), 'R$ 0,05');
  assert.equal(formatCurrencyInputBR('55555555'), 'R$ 555.555,55');
  assert.equal(parseCurrencyInputBR('R$ 555.555,55'), 555555.55);
});

test('formata valores da API e mantém compatibilidade com valores antigos sem máscara', () => {
  assert.equal(formatCurrencyValueBR(555555.55), 'R$ 555.555,55');
  assert.equal(parseCurrencyValueBR('R$ 555.555,55'), 555555.55);
  assert.equal(parseCurrencyValueBR('150000,25'), 150000.25);
  assert.equal(parseCurrencyValueBR('150000.25'), 150000.25);
});
