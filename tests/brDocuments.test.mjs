import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBrDocument,
  isValidCpf,
  isValidCnpj,
  isValidBrDocument,
} from '../src/utils/brDocuments.ts';

test('formata CPF e CNPJ enquanto o usuário digita', () => {
  assert.equal(formatBrDocument('52998224725', 'CPF'), '529.982.247-25');
  assert.equal(formatBrDocument('04252011000110', 'CNPJ'), '04.252.011/0001-10');
  assert.equal(formatBrDocument('12a.345/678', 'CNPJ'), '12.345.678');
});

test('valida os dígitos verificadores e rejeita sequências repetidas', () => {
  assert.equal(isValidCpf('529.982.247-25'), true);
  assert.equal(isValidCpf('529.982.247-24'), false);
  assert.equal(isValidCpf('111.111.111-11'), false);
  assert.equal(isValidCnpj('04.252.011/0001-10'), true);
  assert.equal(isValidCnpj('04.252.011/0001-11'), false);
  assert.equal(isValidCnpj('11.111.111/1111-11'), false);
  assert.equal(isValidBrDocument('529.982.247-25', 'CPF'), true);
  assert.equal(isValidBrDocument('529.982.247-25', 'CNPJ'), false);
});
