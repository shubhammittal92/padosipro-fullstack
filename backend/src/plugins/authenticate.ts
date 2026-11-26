import type { FastifyRequest } from 'fastify';
import { verifyToken } from '../services/jwt';
import { HttpError } from '../errors';

/** preHandler: require a valid Bearer JWT and attach req.userId. */
export async function authenticate(req: FastifyRequest): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new HttpError(401, 'Authentication required');
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const { userId } = verifyToken(token);
    req.userId = userId;
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
}
