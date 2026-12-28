import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activeTab,
  afterLogin,
  tabs,
  panelLabel,
  panelDestination,
} from '../src/navigation/destinations.ts';
test('cinco posições na ordem definida e anúncio é ação central', () => {
  assert.deepEqual(
    tabs.map((t) => t.label),
    ['Explorar', 'Buscar', 'Anunciar', 'Mapa', 'Painel'],
  );
  assert.deepEqual(
    tabs.map((t) => t.path),
    ['/', '/buscar', '/painel/imoveis/novo', '/ver-no-mapa', '/area-do-usuario'],
  );
  for (const tab of tabs.filter((t) => t.name !== 'announce'))
    assert.equal(activeTab(tab.name), tab.name);
  for (const name of ['favoritos', 'anuncios', 'conta']) {
    assert.equal(activeTab(name), 'area-do-usuario');
    assert.equal(activeTab(name, false), 'index');
  }
});
test('a última posição abre a autenticação ou o painel de acordo com a sessão', () => {
  assert.equal(panelLabel(false), 'Entrar');
  assert.equal(panelDestination(false), '/entrar');
  assert.equal(panelLabel(true), 'Painel');
  assert.equal(panelDestination(true), '/area-do-usuario');
});
test('login mantém destino de visitantes e links de edição', () => {
  for (const path of [
    ...tabs.map((t) => t.path),
    '/anuncios',
    '/favoritos',
    '/conta',
    '/painel',
    '/imoveis/13',
    '/painel/imoveis/novo',
    '/painel/imoveis/17/editar',
    '/painel/mensagens',
    '/comparar',
  ])
    assert.equal(afterLogin(path), path);
});
test('destinos desconhecidos, externos ou ambíguos voltam ao painel', () => {
  for (const path of [
    null,
    undefined,
    ['/anuncios'],
    '//example.org',
    'https://example.org',
    '/entrar',
    '/imoveis/-1',
    '/cadastro',
    '/painel/../entrar',
    '/anuncios?x=1',
  ])
    assert.equal(afterLogin(path), '/area-do-usuario');
});
