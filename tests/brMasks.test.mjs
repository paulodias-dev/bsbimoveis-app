import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPostalCodeBR } from '../src/utils/brMasks.ts';

test('aplica a máscara de CEP enquanto o usuário digita', () => {
  assert.equal(formatPostalCodeBR('7509'), '7509');
  assert.equal(formatPostalCodeBR('7509191'), '75091-91');
  assert.equal(formatPostalCodeBR('75091910'), '75091-910');
  assert.equal(formatPostalCodeBR('75.091-910abc'), '75091-910');
  assert.equal(formatPostalCodeBR('750919101234'), '75091-910');
});
