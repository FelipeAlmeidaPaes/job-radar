import { readFileSync } from 'node:fs';
import os from 'node:os';

import Fastify from 'fastify';

// Relativo a este arquivo, e não à pasta atual: vale para src/ e para dist/.
const seedUrl = new URL('../seed/postings.json', import.meta.url);

export function buildApp(options: { version: string; logger?: boolean }) {
  const app = Fastify({ logger: options.logger ?? false });
  const postings: unknown = JSON.parse(readFileSync(seedUrl, 'utf8'));

  app.get('/', async () => ({
    hostname: os.hostname(),
    version: options.version,
  }));

  app.get('/healthz', async () => ({ status: 'ok' }));

  app.get('/postings', async () => postings);

  return app;
}
