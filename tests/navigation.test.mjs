import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { backOrHome } from '../src/navigation/publicNavigation.ts';

// Exercise the installed Expo Router against the real route files without mounting native views.
const require = createRequire(import.meta.url);
const { getRoutes } = require('expo-router/build/getRoutes');
const { getValidInitialRoute } = require('expo-router/build/routeNode');
const app = new URL('../app/', import.meta.url);
function context(key) {
  const source = readFileSync(new URL(key, app), 'utf8');
  const anchor = source.match(/unstable_settings\s*=\s*\{\s*anchor:\s*['"]([^'"]+)/)?.[1];
  return { default: () => null, unstable_settings: { anchor } };
}
context.keys = () =>
  readdirSync(app, { recursive: true })
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => './' + file.replaceAll('\\', '/'));

test('a abertura segue as âncoras públicas até a vitrine', () => {
  let node = getRoutes(context, { platform: 'android', ignoreEntryPoints: true });
  for (const route of ['(public)', '(tabs)', 'index']) {
    node = getValidInitialRoute(node);
    assert.equal(node?.route, route);
  }
});

function history(routes) {
  return {
    canGoBack: () => routes.length > 1,
    back: () => routes.pop(),
    replace: (url) => routes.splice(-1, 1, url),
  };
}

test('login aberto sem histórico volta à vitrine e não cria um ciclo', () => {
  const routes = ['/entrar'];
  backOrHome(history(routes));
  assert.deepEqual(routes, ['/']);
});

test('cancelar o login preserva a tela de detalhe e a lista original', () => {
  const list = { path: '/buscar', city: 'Brasília', offset: 430 };
  const detail = { path: '/imoveis/42', photo: 3 };
  const routes = [list, detail, '/entrar'];
  const navigation = history(routes);
  backOrHome(navigation);
  assert.equal(routes.at(-1), detail);
  backOrHome(navigation);
  assert.equal(routes.at(-1), list);
});

for (const path of ['/cadastro', '/recuperar-senha']) {
  test(path + ' retorna ao login antes da origem', () => {
    const routes = ['/conta', '/entrar', path];
    backOrHome(history(routes));
    assert.deepEqual(routes, ['/conta', '/entrar']);
  });
}

const { getNavigationConfig } = require('expo-router/build/getLinkingConfig');
const { getStateFromPath } = require('expo-router/build/fork/getStateFromPath');
for (const platform of ['android', 'ios']) {
  test(platform + ' resolve a raiz e o link de imóvel sem autenticação', () => {
    const root = getRoutes(context, { platform, ignoreEntryPoints: true });
    const config = getNavigationConfig(root, true, { sitemap: false, notFound: false });
    function routeNames(path) {
      let state = getStateFromPath(path, config);
      const names = [];
      while (state) {
        const current = state.routes[state.index ?? state.routes.length - 1];
        names.push(current.name);
        state = current.state;
      }
      return names.slice(1);
    }
    for (const path of [
      'anuncios',
      'favoritos',
      'buscar',
      'ver-no-mapa',
      'conta',
      'area-do-usuario',
    ]) {
      assert.deepEqual(routeNames('/' + path), ['(public)', '(tabs)', path]);
    }
    assert.deepEqual(routeNames('/'), ['(public)', '(tabs)', 'index']);
    assert.deepEqual(routeNames('/imoveis/42'), ['(public)', 'imoveis/[id]']);
    assert.deepEqual(routeNames('/entrar'), ['(auth)', 'entrar']);
    assert.deepEqual(routeNames('/painel').at(0), '(account)');
  });
}
