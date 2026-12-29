import { test } from 'node:test';
import assert from 'node:assert/strict';
import release from '../scripts/release.cjs';
import {
  acceptedVersion,
  documentText,
  deletionPayload,
} from '../src/features/auth/account.ts';
const base = {
  EXPO_PUBLIC_API_BASE_URL: 'https://api.bsbimoveis.com.br/api',
  EXPO_PUBLIC_FRONTEND_URL: 'https://bsbimoveis.com.br',
  EXPO_PUBLIC_PRIVACY_URL: 'https://qa.bsbimoveis.com.br/policy',
  EXPO_PUBLIC_ACCOUNT_DELETION_URL: 'https://qa.bsbimoveis.com.br/exclusao-de-conta',
  EXPO_PUBLIC_EAS_PROJECT_ID: '11111111-1111-4111-8111-111111111111',
  EXPO_PUBLIC_GOOGLE_AUTH_MODE: 'disabled',
};
test('artefatos do aplicativo têm o formato esperado', () =>
  assert.deepEqual(release.assetIssues(), []));
test('exige chave do mapa Android apenas para o alvo correto', () => {
  assert.deepEqual(release.releaseIssues(base, 'ios'), []);
  assert.deepEqual(release.releaseIssues(base), [
    'Confira EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY',
  ]);
});
test('valida esquema do Google no iOS contra o client ID', () => {
  const env = {
    ...base,
    EXPO_PUBLIC_GOOGLE_AUTH_MODE: 'native',
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: '123-web.apps.googleusercontent.com',
    EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: '123-ios.apps.googleusercontent.com',
  };
  assert.deepEqual(release.releaseIssues(env, 'ios'), [
    'Confira EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME',
  ]);
  assert.deepEqual(
    release.releaseIssues(
      { ...env, EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME: 'com.googleusercontent.apps.123-ios' },
      'ios',
    ),
    [],
  );
});
test('rejeita HTTP, segredos na URL, destino local e links obrigatórios ausentes', () => {
  for (const value of [
    'http://bsbimoveis.com.br',
    'https://a:b@bsbimoveis.com.br',
    'https://127.0.0.1',
    '',
  ]) {
    assert.ok(release.releaseIssues({ ...base, EXPO_PUBLIC_PRIVACY_URL: value }, 'ios').length);
    assert.ok(release.releaseIssues({ ...base, EXPO_PUBLIC_ACCOUNT_DELETION_URL: value }, 'ios').length);
  }
});
test('aceite exige a mesma versão exibida', () => {
  assert.ok(acceptedVersion(8, 8));
  assert.equal(acceptedVersion(9, 8), false);
  assert.equal(acceptedVersion(), false);
  assert.equal(acceptedVersion(0, 0), false);
});
test('mostra texto dos termos e descarta blocos de código', () => {
  assert.equal(
    documentText(
      '<p>Im&oacute;veis &amp; voc&#234;</p><script>oculto</script><p>A&#xE7;&#227;o</p>',
    ),
    'Imóveis & você\nAção',
  );
});
test('pedido de exclusão exige motivo e preserva a senha sem transformação', () => {
  assert.throws(() => deletionPayload('   ', 'pass'));
  assert.throws(() => deletionPayload('x', ''));
  assert.throws(() => deletionPayload('a'.repeat(1001), 'pass'));
  assert.deepEqual(deletionPayload(' sair ', ' senha '), {
    reason: 'sair',
    current_password: ' senha ',
  });
});
