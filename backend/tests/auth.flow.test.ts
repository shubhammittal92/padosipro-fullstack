import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import supertest from 'supertest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import { prisma } from '../src/prisma';
import { hashCode } from '../src/services/otp';

let app: FastifyInstance;
let request: ReturnType<typeof supertest>;

const PASSWORD = 'password123';

async function clean(): Promise<void> {
  await prisma.userTask.deleteMany();
  await prisma.emailOtp.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();
}

/**
 * OTPs are stored hashed, so tests cannot read the real code. We overwrite the
 * stored hash with a known code ("force via db") to drive the verify flow.
 */
async function setKnownOtp(email: string, code = '123456'): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  await prisma.emailOtp.updateMany({
    where: { userId: user.id },
    data: { codeHash: await hashCode(code), attempts: 0, consumed: false }
  });
  return code;
}

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
  request = supertest(app.server);
  await clean();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

describe('auth flow', () => {
  it('register -> verify happy path returns a token', async () => {
    const email = 'happy@test.com';
    await request.post('/auth/register').send({ email, password: PASSWORD }).expect(201);

    const code = await setKnownOtp(email);
    const res = await request.post('/auth/verify').send({ email, code }).expect(200);

    expect(res.body.token).toBeTruthy();
    expect(res.body.profileComplete).toBe(false);
  });

  it('login before verify -> 403 needsVerification', async () => {
    const email = 'unverified@test.com';
    await request.post('/auth/register').send({ email, password: PASSWORD }).expect(201);

    const res = await request.post('/auth/login').send({ email, password: PASSWORD }).expect(403);
    expect(res.body.needsVerification).toBe(true);
  });

  it('wrong OTP decrements attemptsLeft and locks after 5 -> 429', async () => {
    const email = 'lock@test.com';
    await request.post('/auth/register').send({ email, password: PASSWORD }).expect(201);
    await setKnownOtp(email, '123456');

    const wrong = '654321';
    for (const expectedLeft of [4, 3, 2, 1]) {
      const r = await request.post('/auth/verify').send({ email, code: wrong }).expect(400);
      expect(r.body.attemptsLeft).toBe(expectedLeft);
    }

    const locked = await request.post('/auth/verify').send({ email, code: wrong }).expect(429);
    expect(locked.body.error).toBeTruthy();
  });

  it('expired OTP -> 410', async () => {
    const email = 'expired@test.com';
    await request.post('/auth/register').send({ email, password: PASSWORD }).expect(201);
    const code = await setKnownOtp(email);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    await prisma.emailOtp.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(Date.now() - 60_000) }
    });

    await request.post('/auth/verify').send({ email, code }).expect(410);
  });

  it('login succeeds after verification', async () => {
    const email = 'loginok@test.com';
    await request.post('/auth/register').send({ email, password: PASSWORD }).expect(201);
    const code = await setKnownOtp(email);
    await request.post('/auth/verify').send({ email, code }).expect(200);

    const res = await request.post('/auth/login').send({ email, password: PASSWORD }).expect(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.profileComplete).toBe(false);
  });
});
