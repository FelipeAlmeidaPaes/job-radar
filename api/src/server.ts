import { buildApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const version = process.env.APP_VERSION ?? 'dev';

const app = buildApp({ version, logger: true });

// Como PID 1 do container, o node ignora o SIGTERM se ninguém o tratar. O
// close() termina as requisições em andamento, e aí o processo sai sozinho.
process.once('SIGTERM', () => {
  app.log.info('SIGTERM recebido, encerrando');
  void app.close();
});

// O padrão do Fastify é localhost, que deixa a API inacessível no container.
await app.listen({ port, host: '0.0.0.0' });
