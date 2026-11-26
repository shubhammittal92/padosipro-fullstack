# Design

## Architecture

A small Fastify app assembled by a `buildApp()` factory (`src/app.ts`), which registers
helmet, CORS, a per-route rate limiter, one central error handler, and four route modules.
`src/index.ts` only wires the factory to a listening socket and graceful shutdown — so tests
import the same app and drive it with supertest, with zero divergence from production wiring.

Layers:

- **Routes** (`src/routes/*`) — HTTP shape, zod validation, status codes.
- **Services** (`src/services/*`) — `otp` (pure, unit-tested), `mailer`, `jwt`.
- **Data** (Prisma + SQLite) — `User`, `EmailOtp`, `Profile`, `Task`, `UserTask`.

### OTP flow

Register creates an unverified `User` and an `EmailOtp` holding only the **argon2 hash** of a
6-digit code. Verify loads the latest OTP and checks, in order: consumed → expired (410) →
locked (429) → code match. Wrong guesses increment `attempts` and return `attemptsLeft`; the
5th wrong guess marks the OTP consumed and returns 429 (a correct guess afterwards can't
succeed — true invalidation). Resend is throttled by `lastSentAt`; issuing a new code deletes
the prior one, so only one code is ever live per user.

### Security choices

- Passwords **and** OTPs are argon2-hashed; plaintext codes exist only in memory long enough
  to be emailed.
- Login returns a single generic `Invalid email or password` for both unknown-email and
  bad-password to avoid account enumeration.
- JWTs are 7-day, subject = user id. helmet sets secure headers; CORS and a light per-IP rate
  limit guard the auth routes. The server binds to `127.0.0.1` by default.
- Every request body is zod-validated; a central error handler maps `ZodError`,
  `HttpError`, and framework 429/400s to a consistent `{ error }` envelope.

## Trade-offs: SQLite vs Postgres

SQLite is zero-setup, perfect for a reviewer running one command and for fast, isolated tests
(a throwaway `test.db`). The cost: single-writer concurrency, no real network access, and a
few Postgres niceties missing (native enums, richer types). Because all data access goes
through Prisma, moving to Postgres is a `datasource` url change plus a migration — no app-code
rewrite. For a real multi-instance deployment I'd use Postgres; for this assignment SQLite
keeps the feedback loop tight.

## Deliberately left out

- Email delivery in tests (stubbed via nodemailer `json` transport — no network).
- Refresh tokens / token revocation (7-day access token only).
- Pagination on `/tasks` (catalogue is small and seeded).
- Password reset, account lockout beyond the OTP, and audit logging.

## If I had another week

- Postgres + `prisma migrate` migration history (instead of `db push`).
- Refresh-token rotation and logout.
- Request-id logging, structured metrics, and a `/health` readiness check that pings the DB.
- OpenAPI schema generated from the zod validators, and contract tests per endpoint.
- A background job to purge expired/consumed OTPs.
