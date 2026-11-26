# PadosiPro — Full-Stack Developer Assignment

A native mobile app with its own backend that implements the first user journey of a
lifestyle-management service: **register → verify email by OTP → log in → complete profile →
choose the tasks you want handled → home**.

| Layer | Stack |
|---|---|
| **Backend** (`backend/`) | Node · TypeScript · Fastify · Prisma · SQLite · argon2 · JWT · Zod · Vitest |
| **Mobile** (`mobile/`) | Expo · React Native · TypeScript · React Navigation · expo-secure-store |

Each folder has its own `README.md`; the backend also ships a one-page [`DESIGN.md`](backend/DESIGN.md).

---

## Quick start (runs in a few minutes)

**Prerequisites:** Node 20+, npm. To run the app: Expo Go on a phone, an Android emulator, or a browser (web).

### 1. Backend — terminal 1
```bash
cd backend
cp .env.example .env
npm install
npm run setup     # prisma db push + seed (25 tasks across 5 categories)
npm run dev       # http://localhost:4000
```
The 6-digit OTP is printed to this console by default (`[dev-mail] OTP for <email>: ######`) —
no SMTP or internet required. Set `MAIL_TRANSPORT=ethereal` for a viewable email, or
`docker compose up` for a local Mailpit inbox at http://localhost:8025.

Run the tests: `npm test` → OTP service + full auth flow.

### 2. Mobile app — terminal 2
```bash
cd mobile
npm install
# Android emulator:
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:4000 npx expo start   # then press a
# Phone via Expo Go (same Wi-Fi, use your machine's LAN IP):
EXPO_PUBLIC_API_BASE_URL=http://<LAN-ip>:4000 npx expo start   # then scan the QR
# Browser (web):
EXPO_PUBLIC_API_BASE_URL=http://localhost:4000 npx expo start --web
```

### Android APK
```bash
cd mobile
npx eas build -p android --profile preview      # cloud build (free Expo account)
```

---

## Feature coverage

**Authentication & OTP**
- Register with email + password (argon2 hashing, min 8 chars).
- Email OTP: 6 digits, 10-minute expiry, single-use, max 5 wrong attempts → lockout, 30-second
  resend cooldown. **Only an argon2 hash of the code is stored** — never the plaintext.
- Login restricted to verified users; a generic `401` on bad credentials (no account enumeration).
- JWT (7-day expiry) returned on verify/login.

**Profile & tasks**
- First-login profile: name, Indian `+91` 10-digit mobile (validated + normalized), address,
  optional business name.
- Seeded catalogue of 25 tasks across 5 categories; grouped list with search and multi-select;
  selections saved per user.

**Mobile UX**
- Session persists across app restarts (`expo-secure-store` on native, `localStorage` on web),
  restored on launch via `GET /me`.
- Inline validation and explicit **loading / empty / error** states with retry on every
  networked screen — no dead ends.

**Engineering quality**
- Server-side Zod validation on every request; one consistent `{ error }` response shape.
- `@fastify/helmet`, CORS, and per-route rate limiting; backend binds to `127.0.0.1` by default.
- Vitest tests cover the risky logic: OTP expiry, attempt lockout, and login rules.

---

## Project structure
```
padosipro-assignment/
├── backend/          # Fastify + Prisma REST API
│   ├── src/
│   │   ├── routes/           # auth, profile, tasks, me
│   │   ├── services/         # otp, jwt, mailer (pure, testable)
│   │   ├── plugins/          # auth guard
│   │   └── app.ts            # Fastify factory, error handler, security plugins
│   ├── prisma/               # schema + seed
│   ├── tests/                # otp.service + auth.flow (Vitest/supertest)
│   ├── README.md · DESIGN.md
├── mobile/           # Expo React Native app
│   └── src/
│       ├── screens/          # Register, Verify, Login, Profile, TaskSelection, Home
│       ├── api/              # typed client + shared types
│       ├── context/          # AuthContext (session)
│       ├── components/       # Button, Input, Screen, Loading/Empty/Error states
│       └── navigation/       # auth vs app stacks
└── README.md
```

## Notes
- AI assistants were used during development, as the brief permits; the architecture and every
  file are my own and I can walk through any part.
- No PadosiPro production APIs are called; `app.padosipro.com` was used only as a visual/flow
  reference. Test data only.
