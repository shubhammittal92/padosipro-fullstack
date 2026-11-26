# PadosiPro Backend

Auth + email-OTP verification, user profile, and task selection for a lifestyle-management
service. Node 20 · TypeScript · Fastify · Prisma · SQLite.

## Prerequisites

- Node.js 20+ and npm
- (Optional) Docker, for the Mailpit-based mail flow

## One-command setup

```bash
npm install && npm run setup && npm run dev
```

- `npm install` also runs `prisma generate` (postinstall).
- `npm run setup` = `prisma db push` (creates `prisma/dev.db`) + seeds 25 tasks.
- `npm run dev` starts Fastify on `http://127.0.0.1:4000` with auto-reload.

Copy `.env.example` to `.env` and set a real `JWT_SECRET` (a dev `.env` is included for convenience and is gitignored).

## Environment

| Var | Default | Purpose |
|---|---|---|
| `PORT` / `HOST` | `4000` / `127.0.0.1` | Bind address |
| `JWT_SECRET` | dev value | Signs 7-day JWTs |
| `DATABASE_URL` | `file:./dev.db` | SQLite path (relative to `prisma/`) |
| `OTP_TTL_MINUTES` | `10` | OTP lifetime |
| `OTP_MAX_ATTEMPTS` | `5` | Wrong tries before lockout |
| `OTP_RESEND_COOLDOWN_SECONDS` | `30` | Resend throttle |
| `RATE_LIMIT_MAX` | `100` | Per-IP/min on auth routes |
| `MAIL_TRANSPORT` | `console` | `console`=print OTP to server console (zero setup), `ethereal`=emailed preview URL, `smtp`=SMTP vars, `json`=no network |
| `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM` | — | SMTP settings |

## Reading the OTP email

OTPs are never returned by the API. Read the 6-digit code from the server:

- **Console (default, zero setup):** the server prints `[dev-mail] OTP for <email>: <code>` to its
  console on every send. No internet or Docker needed — this is the fastest way to test the flow.
- **Ethereal:** set `MAIL_TRANSPORT=ethereal`; the server logs an `OTP email preview URL` you open
  in a browser to see the rendered email (needs internet).
- **Mailpit (Docker):** `docker compose up` starts the API + Mailpit with `MAIL_TRANSPORT=smtp`.
  Open the inbox UI at **http://localhost:8025**.

## Run with Docker

```bash
docker compose up --build
# API  -> http://localhost:4000
# Mail -> http://localhost:8025
```

## Tests

```bash
npm test
```

Vitest + supertest. A dedicated `prisma/test.db` is reset and seeded before the run
(`tests/global-setup.ts`); mail uses the no-network `json` transport.

## API

Base `http://localhost:4000`. Authenticated routes need `Authorization: Bearer <jwt>`.
All errors are `{ "error": "..." }` with the documented status.

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/register` | — | `{email,password}` → 201. Password ≥8. Verified dup → 409; unverified dup → resend 200; bad email → 400 |
| POST | `/auth/verify` | — | `{email,code}` → 200 `{token,profileComplete}`. Wrong → 400 `{error,attemptsLeft}`; 5 wrong → 429; expired → 410; used → 400 |
| POST | `/auth/resend` | — | `{email}` → 200. Within cooldown → 429 `{error,retryAfterSeconds}`; verified → 400 |
| POST | `/auth/login` | — | `{email,password}` → 200 `{token,profileComplete}`. Unverified → 403 `{needsVerification}`; bad creds → 401 generic |
| GET | `/me` | ✓ | `{user,profile|null,selectedTaskIds}` |
| POST | `/profile` | ✓ | `{name,mobile,address,businessName?}` → 200 `{profile}`. Mobile normalized to `+91XXXXXXXXXX` |
| GET | `/tasks` | — | `[{category,tasks:[{id,name,description}]}]` |
| POST | `/tasks/select` | ✓ | `{taskIds:number[]}` → 200 `{selectedTaskIds}` (replaces selection) |
| GET | `/tasks/selected` | ✓ | `{selectedTaskIds,tasks}` |
