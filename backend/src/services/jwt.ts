import jwt from 'jsonwebtoken';
import { config } from '../config';

export function signToken(userId: number, email: string): string {
  return jwt.sign({ email }, config.jwtSecret, {
    subject: String(userId),
    expiresIn: config.jwtExpiresInSeconds
  });
}

export function verifyToken(token: string): { userId: number; email: string } {
  const decoded = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
  return { userId: Number(decoded.sub), email: String(decoded.email) };
}
