import 'fastify';

declare module 'fastify' {
  interface FastifyRequest {
    // Set by the authenticate preHandler after verifying the Bearer JWT.
    userId?: number;
  }
}
