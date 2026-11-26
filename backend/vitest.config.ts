import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    // Tests share a single SQLite file; run files serially to avoid write races.
    fileParallelism: false,
    hookTimeout: 30000,
    testTimeout: 30000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'file:./test.db',
      JWT_SECRET: 'test-secret-key-not-for-prod',
      MAIL_TRANSPORT: 'json',
      RATE_LIMIT_MAX: '1000',
      OTP_TTL_MINUTES: '10',
      OTP_MAX_ATTEMPTS: '5',
      OTP_RESEND_COOLDOWN_SECONDS: '30'
    }
  }
});
