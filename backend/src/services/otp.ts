import { randomInt } from 'node:crypto';
import argon2 from 'argon2';

/** Cryptographically-random 6-digit code, zero-padded ("000000".."999999"). */
export function generate6Digit(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

/** argon2 hash of the code. We persist only this, never the plaintext. */
export function hashCode(code: string): Promise<string> {
  return argon2.hash(code);
}

/** Constant-time comparison of a candidate code against the stored hash. */
export async function verifyCode(hash: string, code: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, code);
  } catch {
    return false;
  }
}

/** True once `now` has passed `expiresAt`. */
export function isExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return now.getTime() > expiresAt.getTime();
}
