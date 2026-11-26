import Fastify, { type FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import { config } from './config';
import { HttpError } from './errors';
import { authRoutes } from './routes/auth';
import { meRoutes } from './routes/me';
import { profileRoutes } from './routes/profile';
import { taskRoutes } from './routes/tasks';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.isTest ? false : { level: process.env.LOG_LEVEL ?? 'info' }
  });

  await app.register(helmet);
  await app.register(cors, { origin: true });
  // Registered globally-off; opted into per auth route via route config.
  await app.register(rateLimit, {
    global: false,
    max: config.rateLimitMax,
    timeWindow: '1 minute'
  });

  // Central error handler -> consistent { error, ...details }.
  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ error: err.issues[0]?.message ?? 'Invalid request body' });
    }
    if (err instanceof HttpError) {
      return reply.code(err.statusCode).send({ error: err.message, ...(err.details ?? {}) });
    }
    // @fastify/rate-limit and schema validation surface statusCode on the error.
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 429) {
      return reply.code(429).send({ error: 'Too many requests. Please slow down.' });
    }
    if (status === 400 || (err as { validation?: unknown }).validation) {
      return reply.code(400).send({ error: err.message });
    }
    req.log.error(err);
    return reply.code(500).send({ error: 'Internal server error' });
  });

  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: 'Not found' }));

  app.get('/health', async () => ({ status: 'ok' }));

  await app.register(authRoutes);
  await app.register(meRoutes);
  await app.register(profileRoutes);
  await app.register(taskRoutes);

  return app;
}
