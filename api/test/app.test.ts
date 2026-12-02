import assert from 'node:assert/strict';
import os from 'node:os';
import { test } from 'node:test';

import { buildApp } from '../src/app.js';

test('GET /healthz responde 200 com status ok', async (t) => {
  const app = buildApp({ version: 'teste' });
  t.after(() => app.close());

  const res = await app.inject('/healthz');

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { status: 'ok' });
});

test('GET / devolve o hostname e a versão', async (t) => {
  const app = buildApp({ version: '9.8.7' });
  t.after(() => app.close());

  const res = await app.inject('/');

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { hostname: os.hostname(), version: '9.8.7' });
});

test('GET /postings devolve as vagas do seed com todos os campos', async (t) => {
  const app = buildApp({ version: 'teste' });
  t.after(() => app.close());

  const res = await app.inject('/postings');

  assert.equal(res.statusCode, 200);
  const postings = res.json();
  // Mínimo, e não igual a 5: o passo 11 do roteiro acrescenta uma vaga.
  assert.ok(postings.length >= 5);
  for (const posting of postings) {
    assert.deepEqual(Object.keys(posting).sort(), [
      'company',
      'id',
      'location',
      'remote',
      'source',
      'title',
      'url',
    ]);
    assert.equal(typeof posting.remote, 'boolean');
  }
  const ids = postings.map((posting: { id: number }) => posting.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos no seed');
});
