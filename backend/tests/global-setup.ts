import { execSync } from 'node:child_process';

// Runs once before the suite: rebuild a clean test SQLite db and seed tasks.
export default async function setup(): Promise<void> {
  const env = { ...process.env, DATABASE_URL: 'file:./test.db' };
  execSync('npx prisma db push --skip-generate --force-reset --accept-data-loss', {
    stdio: 'inherit',
    env
  });
  execSync('npx tsx prisma/seed.ts', { stdio: 'inherit', env });
}
