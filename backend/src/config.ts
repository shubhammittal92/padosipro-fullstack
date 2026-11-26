import dotenv from 'dotenv';

dotenv.config();

const num = (v: string | undefined, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) && v !== undefined && v !== '' ? n : fallback;
};

export const config = {
  port: num(process.env.PORT, 4000),
  // Private-by-default bind. docker-compose overrides to 0.0.0.0.
  host: process.env.HOST ?? '127.0.0.1',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-insecure-secret-change-me',
  // 7 days, expressed in seconds for jsonwebtoken.
  jwtExpiresInSeconds: 60 * 60 * 24 * 7,
  otpTtlMinutes: num(process.env.OTP_TTL_MINUTES, 10),
  otpMaxAttempts: num(process.env.OTP_MAX_ATTEMPTS, 5),
  otpResendCooldownSeconds: num(process.env.OTP_RESEND_COOLDOWN_SECONDS, 30),
  rateLimitMax: num(process.env.RATE_LIMIT_MAX, 100),
  isTest: process.env.NODE_ENV === 'test',
  mail: {
    // console (default, zero-setup: OTP printed to the server console) | ethereal | smtp | json
    transport: process.env.MAIL_TRANSPORT || 'console',
    host: process.env.SMTP_HOST ?? '',
    port: num(process.env.SMTP_PORT, 1025),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.MAIL_FROM ?? 'PadosiPro <no-reply@padosipro.local>'
  }
};
