import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import os from 'node:os';
import { createInterface } from 'node:readline';
import { test, type TestContext } from 'node:test';

// Sobe o servidor como processo, do jeito que o container faz, e espera o log
// que avisa que ele está escutando.
async function startServer(t: TestContext, env: Record<string, string>) {
  const { PORT, APP_VERSION, ...parentEnv } = process.env;
  const child = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    env: { ...parentEnv, ...env },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
      await once(child, 'exit');
    }
  });

  for await (const line of createInterface({ input: child.stdout })) {
    if (line.includes('Server listening at')) return child;
  }
  throw new Error('o servidor terminou sem escutar em nenhuma porta');
}

test('usa PORT e APP_VERSION do ambiente', async (t) => {
  await startServer(t, { PORT: '34567', APP_VERSION: '1.2.3' });

  const res = await fetch('http://127.0.0.1:34567/');

  assert.equal((await res.json()).version, '1.2.3');
});

// Dentro do container, o tráfego chega pelo IP do pod, e não por localhost.
test('responde fora de localhost', async (t) => {
  const external = Object.values(os.networkInterfaces())
    .flat()
    .find((address) => address?.family === 'IPv4' && !address.internal);
  if (!external) return t.skip('máquina sem interface de rede externa');

  await startServer(t, { PORT: '34569' });

  const res = await fetch(`http://${external.address}:34569/healthz`);
  assert.equal(res.status, 200);
});

// É o sinal que o Kubernetes manda ao pod antes de matar com SIGKILL.
test('encerra limpo no SIGTERM', async (t) => {
  if (process.platform === 'win32') {
    return t.skip('o Windows não entrega SIGTERM ao processo');
  }
  const child = await startServer(t, { PORT: '34570' });

  child.kill('SIGTERM');
  const [code, signal] = await once(child, 'exit');

  assert.deepEqual({ code, signal }, { code: 0, signal: null });
});

test('sem APP_VERSION a versão é dev', async (t) => {
  await startServer(t, { PORT: '34568' });

  const res = await fetch('http://127.0.0.1:34568/');

  assert.equal((await res.json()).version, 'dev');
});
