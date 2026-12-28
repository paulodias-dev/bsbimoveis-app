import test from 'node:test';
import assert from 'node:assert/strict';
import { gridLayout, parseResultView } from '../src/features/discovery/viewLayout.ts';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { sdkMajor, diagnose } = require('../scripts/android-diagnose.cjs');

test('grade usa duas colunas em celulares e amplia em telas maiores', () => {
  for (const width of [320, 375, 430]) {
    const { columns, gap, cardWidth } = gridLayout(width);
    assert.equal(columns, 2);
    assert.equal(cardWidth * columns + gap * (columns - 1), width - 24);
  }
  assert.equal(gridLayout(480).columns, 3);
  assert.equal(gridLayout(900).columns, 4);
  assert.equal(gridLayout(1600).cardWidth, gridLayout(960).cardWidth);
  assert.equal(gridLayout(280).columns, 1);
});
test('preferência inválida retorna à lista', () => {
  assert.equal(parseResultView('grid'), 'grid');
  for (const value of ['list', 'map', null, undefined])
    assert.equal(parseResultView(value), 'list');
});
test('diagnóstico compara SDK declarado e instalado sem depender do ADB', () => {
  assert.equal(sdkMajor('~58.1.5'), 58);
  assert.equal(sdkMajor('^58.1.5'), 58);
  assert.equal(sdkMajor('unknown'), null);
  assert.equal(diagnose({ declared: '^58.1.5', installed: '58.1.5', adb: true }).issues.length, 0);
  assert.equal(diagnose({ declared: '^58.1.5', installed: '59.0.1', adb: false }).issues.length, 2);
});
