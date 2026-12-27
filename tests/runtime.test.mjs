import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// Compila os módulos usados pelo app, substituindo apenas os aliases do Metro.
const dir = mkdtempSync(join(tmpdir(), 'bsb-http-'));
function compile(source, name) {
  const input = readFileSync(new URL('../src/' + source, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(input, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  writeFileSync(
    join(dir, name + '.mjs'),
    outputText.replaceAll('@/config/env', './env.mjs').replaceAll('@/types/api', './api.mjs'),
  );
}
const requests = [];
let client, configure, token, generation, cleared;
const server = createServer(async (req, res) => {
  let body = '';
  for await (const part of req) body += part;
  requests.push({ path: req.url, headers: req.headers, body });
  res.setHeader('Content-Type', 'application/json');
  if (req.url === '/validation') {
    res.statusCode = 422;
    return res.end(JSON.stringify({ errors: { reason: ['Informe o motivo.'] } }));
  }
  if (req.url === '/invalid') return res.end('<html>');
  if (req.url === '/slow') return setTimeout(() => res.end('{}'), 100);
  if (req.url === '/fail') {
    res.statusCode = 503;
    return res.end('{"message":"internal details"}');
  }
  if (req.url === '/limit') {
    res.statusCode = 429;
    return res.end('{}');
  }
  if (
    req.url === '/denied' ||
    (req.url === '/payment' && req.headers.authorization !== 'Bearer new')
  )
    res.statusCode = 401;
  res.end(JSON.stringify({ ok: res.statusCode === 200 }));
});
before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  process.env.EXPO_PUBLIC_API_BASE_URL = 'http://127.0.0.1:' + server.address().port;
  compile('types/api.ts', 'api');
  compile('config/env.ts', 'env');
  compile('services/apiClient.ts', 'client');
  const mod = await import(pathToFileURL(join(dir, 'client.mjs')).href);
  client = mod.apiClient;
  configure = (refresh) => {
    token = 'old';
    generation = 1;
    cleared = 0;
    requests.length = 0;
    mod.configureApiClient({
      generation: () => generation,
      getAccessToken: () => token,
      refreshAccessToken: refresh,
      clearAuth: () => {
        cleared++;
        token = null;
      },
    });
  };
});
after(() => {
  server.closeAllConnections();
  server.close();
  rmSync(dir, { recursive: true, force: true });
});
test('PIX repete corpo e chave apenas uma vez após renovação', async () => {
  configure(async () => (token = 'new'));
  const payload = { offer_id: 8 };
  assert.deepEqual(await client.post('/payment', payload, { idempotencyKey: 'same' }), {
    ok: true,
  });
  assert.equal(requests.length, 2);
  assert.deepEqual(
    requests.map((r) => r.headers.authorization),
    ['Bearer old', 'Bearer new'],
  );
  for (const r of requests) {
    assert.equal(r.headers['x-idempotency-key'], 'same');
    assert.deepEqual(JSON.parse(r.body), payload);
  }
});
test('401 em rota pública não envia token nem renova a sessão', async () => {
  configure(() => assert.fail());
  await assert.rejects(client.get('/denied', { auth: false }), { status: 401 });
  assert.equal(requests[0].headers.authorization, undefined);
  assert.equal(cleared, 0);
});
test('401 repetido encerra a sessão sem loop', async () => {
  configure(async () => (token = 'new'));
  await assert.rejects(client.get('/denied'), { status: 401 });
  assert.equal(requests.length, 2);
  assert.equal(cleared, 1);
});
test('falha transitória na renovação conserva a sessão', async () => {
  configure(async () => {
    throw new Error('conexão');
  });
  await assert.rejects(client.get('/denied'), /conexão/);
  assert.equal(cleared, 0);
});
test('mudança de conta durante a renovação impede repetir operação', async () => {
  configure(async () => {
    generation++;
    return (token = 'new');
  });
  await assert.rejects(client.post('/payment', {}), { type: 'session_changed' });
  assert.equal(requests.length, 1);
  assert.equal(cleared, 0);
});
test('descarta resposta antiga de outra sessão', async () => {
  configure();
  const task = client.get('/slow');
  generation++;
  await assert.rejects(task, { type: 'session_changed' });
});
test('cancelamento e limite de tempo são distintos', async () => {
  configure();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(client.get('/slow', { signal: controller.signal }), {
    name: 'AbortError',
  });
  await assert.rejects(client.get('/slow', { timeoutMs: 10 }), { type: 'timeout' });
});
test('não encaminha token para URL externa', async () => {
  configure();
  await assert.rejects(client.get('https://example.org'), { status: 400 });
  assert.equal(requests.length, 0);
});
test('trata HTML inesperado, limitação e indisponibilidade sem expor erro interno', async () => {
  configure();
  await assert.rejects(client.get('/invalid'), { status: 502 });
  await assert.rejects(client.get('/limit'), /Muitas tentativas/);
  await assert.rejects(
    client.get('/fail'),
    (e) => e.status === 503 && !e.message.includes('internal'),
  );
});

test('exibe a validação da API para o primeiro campo inválido', async () => {
  configure();
  await assert.rejects(client.post('/validation', {}), {
    status: 422,
    message: 'Informe o motivo.',
  });
});
test('401 tardio usa token já renovado sem iniciar novo refresh', async () => {
  configure(() => assert.fail());
  const task = client.post('/payment', {});
  token = 'new';
  await task;
  assert.equal(requests.length, 2);
  assert.equal(cleared, 0);
});
