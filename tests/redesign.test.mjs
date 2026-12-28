import test from 'node:test';
import assert from 'node:assert/strict';
import { activeTab, afterLogin, tabs } from '../src/navigation/destinations.ts';
test('quatro destinos estáveis, busca e mapa em Explorar', () => {
  assert.deepEqual(
    tabs.map((t) => t.label),
    ['Explorar', 'Favoritos', 'Meus anúncios', 'Conta'],
  );
  assert.deepEqual(
    tabs.map((t) => t.path),
    ['/', '/favoritos', '/anuncios', '/conta'],
  );
  for (const tab of tabs) assert.equal(activeTab(tab.name), tab.name);
  for (const name of ['buscar', 'ver-no-mapa']) assert.equal(activeTab(name), 'index');
});
test('login mantém destino de visitantes e links de edição', () => {
  for (const path of [
    ...tabs.map((t) => t.path),
    '/buscar',
    '/ver-no-mapa',
    '/imoveis/13',
    '/painel/imoveis/novo',
    '/painel/imoveis/17/editar',
    '/painel/mensagens',
    '/comparar',
  ])
    assert.equal(afterLogin(path), path);
});
test('destinos desconhecidos, externos ou ambíguos voltam à conta', () => {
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
    assert.equal(afterLogin(path), '/conta');
});
