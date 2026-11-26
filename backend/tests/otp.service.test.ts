import { describe, it, expect } from 'vitest';
import { generate6Digit, hashCode, verifyCode, isExpired } from '../src/services/otp';

describe('otp service', () => {
  it('generates 6-digit numeric codes', () => {
    for (let i = 0; i < 100; i++) {
      const code = generate6Digit();
      expect(code).toMatch(/^\d{6}$/);
      expect(code).toHaveLength(6);
    }
  });

  it('hash/verify roundtrip', async () => {
    const code = generate6Digit();
    const hash = await hashCode(code);

    expect(hash).not.toBe(code); // never stored in plaintext
    expect(await verifyCode(hash, code)).toBe(true);

    const wrong = code === '123456' ? '654321' : '123456';
    expect(await verifyCode(hash, wrong)).toBe(false);
  });

  it('isExpired returns true for past and false for future', () => {
    expect(isExpired(new Date(Date.now() - 1000))).toBe(true);
    expect(isExpired(new Date(Date.now() + 10_000))).toBe(false);
  });
});
