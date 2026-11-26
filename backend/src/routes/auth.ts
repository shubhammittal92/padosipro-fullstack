import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import argon2 from 'argon2';
import { prisma } from '../prisma';
import { config } from '../config';
import { HttpError } from '../errors';
import { generate6Digit, hashCode, verifyCode, isExpired } from '../services/otp';
import { sendOtpEmail } from '../services/mailer';
import { signToken } from '../services/jwt';

const emailSchema = z.string().trim().toLowerCase().email('A valid email is required');

const registerBody = z.object({
  email: emailSchema,
  password: z.string().min(8, 'Password must be at least 8 characters')
});
const verifyBody = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits')
});
const resendBody = z.object({ email: emailSchema });
const loginBody = z.object({ email: emailSchema, password: z.string().min(1, 'Password is required') });

/** Replace any existing OTP for the user with a fresh one; returns the plaintext code to email. */
async function issueOtp(userId: number): Promise<string> {
  const code = generate6Digit();
  const codeHash = await hashCode(code);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.otpTtlMinutes * 60_000);
  await prisma.emailOtp.deleteMany({ where: { userId } });
  await prisma.emailOtp.create({ data: { userId, codeHash, expiresAt, lastSentAt: now } });
  return code;
}

async function profileComplete(userId: number): Promise<boolean> {
  const profile = await prisma.profile.findUnique({ where: { userId } });
  return profile !== null;
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  // Light rate limit applied only to these auth routes.
  const rl = { config: { rateLimit: { max: config.rateLimitMax, timeWindow: '1 minute' } } };

  app.post('/auth/register', rl, async (req, reply) => {
    const { email, password } = registerBody.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      if (existing.isVerified) {
        throw new HttpError(409, 'An account with this email already exists');
      }
      // Existing but unverified: regenerate + resend, 200.
      const code = await issueOtp(existing.id);
      await sendOtpEmail(email, code, app.log);
      return reply.code(200).send({ message: 'Verification code resent. Please check your email.' });
    }

    const passwordHash = await argon2.hash(password);
    const user = await prisma.user.create({ data: { email, passwordHash } });
    const code = await issueOtp(user.id);
    await sendOtpEmail(email, code, app.log);
    return reply.code(201).send({ message: 'Registered. A verification code has been emailed to you.' });
  });

  app.post('/auth/verify', rl, async (req, reply) => {
    const { email, code } = verifyBody.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new HttpError(400, 'Invalid verification request');
    if (user.isVerified) throw new HttpError(400, 'Account is already verified');

    const otp = await prisma.emailOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });
    if (!otp) throw new HttpError(400, 'No verification code found. Please request a new one.');
    if (otp.consumed) throw new HttpError(400, 'This verification code has already been used');
    if (isExpired(otp.expiresAt)) {
      throw new HttpError(410, 'Verification code has expired. Please request a new one.');
    }
    if (otp.attempts >= config.otpMaxAttempts) {
      throw new HttpError(429, 'Too many incorrect attempts. Please request a new code.');
    }

    const ok = await verifyCode(otp.codeHash, code);
    if (!ok) {
      const attempts = otp.attempts + 1;
      if (attempts >= config.otpMaxAttempts) {
        // Lock: invalidate the code so even a correct guess no longer works.
        await prisma.emailOtp.update({ where: { id: otp.id }, data: { attempts, consumed: true } });
        throw new HttpError(429, 'Too many incorrect attempts. Please request a new code.');
      }
      await prisma.emailOtp.update({ where: { id: otp.id }, data: { attempts } });
      throw new HttpError(400, 'Incorrect verification code', {
        attemptsLeft: config.otpMaxAttempts - attempts
      });
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { isVerified: true } }),
      prisma.emailOtp.update({ where: { id: otp.id }, data: { consumed: true } })
    ]);

    const token = signToken(user.id, user.email);
    return reply.code(200).send({ token, profileComplete: await profileComplete(user.id) });
  });

  app.post('/auth/resend', rl, async (req, reply) => {
    const { email } = resendBody.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new HttpError(404, 'No account found for this email');
    if (user.isVerified) throw new HttpError(400, 'Account is already verified');

    const otp = await prisma.emailOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });
    if (otp) {
      const elapsed = (Date.now() - otp.lastSentAt.getTime()) / 1000;
      if (elapsed < config.otpResendCooldownSeconds) {
        throw new HttpError(429, 'Please wait before requesting another code', {
          retryAfterSeconds: Math.ceil(config.otpResendCooldownSeconds - elapsed)
        });
      }
    }

    const code = await issueOtp(user.id);
    await sendOtpEmail(email, code, app.log);
    return reply.code(200).send({ message: 'A new verification code has been emailed to you.' });
  });

  app.post('/auth/login', rl, async (req, reply) => {
    const { email, password } = loginBody.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    // Generic message on both unknown-email and bad-password to avoid enumeration.
    const genericMsg = 'Invalid email or password';
    if (!user) throw new HttpError(401, genericMsg);
    const ok = await argon2.verify(user.passwordHash, password).catch(() => false);
    if (!ok) throw new HttpError(401, genericMsg);

    if (!user.isVerified) {
      throw new HttpError(403, 'Please verify your email before logging in', { needsVerification: true });
    }

    const token = signToken(user.id, user.email);
    return reply.code(200).send({ token, profileComplete: await profileComplete(user.id) });
  });
}
