# Padosi Pro — Mobile

A fully native Expo + React Native + TypeScript app for a lifestyle-management
product. Email/OTP auth with a session that survives app restarts, a one-time
profile step, searchable multi-select task picking, and a home list of selected
tasks. No WebViews — every screen is native.

## Prerequisites

- Node.js 18+ (LTS recommended)
- Expo CLI via `npx` (no global install needed)
- The Padosi Pro backend running and reachable (default `http://localhost:4000`)
- For a device/emulator: Expo Go, or an Android emulator / iOS simulator

## Run

```bash
npm install
npx expo start
```

Then press `a` for Android, `i` for iOS, or scan the QR code with Expo Go.

## Pointing at the backend

The API base URL is resolved in this order (see `src/config/index.ts`):

1. `EXPO_PUBLIC_API_BASE_URL` environment variable
2. `extra.apiBaseUrl` in `app.json`
3. Platform default — `http://localhost:4000` (iOS/web) or `http://10.0.2.2:4000` (Android)

**Android emulator:** `localhost` points at the emulator itself, not your
machine. Use `http://10.0.2.2:4000` (this is the default on Android) or set it
explicitly:

```bash
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:4000 npx expo start
```

**Physical device:** use your machine's LAN IP, e.g.

```bash
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:4000 npx expo start
```

## Build an Android APK

Cloud build with EAS (produces an installable APK via the `preview` profile):

```bash
npm install -g eas-cli      # once
eas login
eas build -p android --profile preview
```

EAS prints a download URL for the `.apk` when the build finishes.

### Local APK build (no EAS cloud)

Requires Android SDK + JDK 17 installed.

```bash
npx expo prebuild -p android      # generates the native android/ project
cd android
./gradlew assembleRelease         # APK at android/app/build/outputs/apk/release/
```

Android-only delivery is fine for this assignment; the project also runs on iOS
and web via the same `npx expo start`.

## Project layout

```
mobile/
  App.tsx                     App entry: providers + navigator
  app.json                    Expo config (extra.apiBaseUrl override)
  eas.json                    EAS build profiles (preview = APK)
  src/
    api/
      client.ts               fetch wrapper + typed api.* surface, ApiError
      types.ts                request/response types
    config/index.ts           API base URL resolution
    context/AuthContext.tsx   token storage + session restore on launch
    components/                Button, Input, Screen, LoadingState,
                               ErrorState, EmptyState
    navigation/
      RootNavigator.tsx        auth vs app stack switch
      types.ts                 param lists + typed screen props
    screens/                   Register, Verify, Login, Profile,
                               TaskSelection, Home
    theme/index.ts             colors / spacing / radius / typography
    utils/validation.ts        inline form validators
```

## Notes on behaviour

- The token is stored with `expo-secure-store`, so login survives app restarts.
  On launch the app reads the token, calls `GET /me`, and routes to Login,
  Profile, or Home accordingly.
- Every networked screen renders explicit loading, empty, and error states, and
  errors offer a retry — no dead ends.
- Profile is shown exactly once, right after first verification/login when no
  profile exists.
