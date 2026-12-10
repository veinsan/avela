# Avela Mobile App

React Native (Expo SDK 58) app for Avela, in JavaScript (D-28). One APK serves residents and simulated facility staff; the signed-in role decides the tabs. App text is Indonesian. All accounts, staff, facilities, and cases are fictional, and the app says so.

## Run

Prerequisites: Node.js 20 or newer, and Expo Go or an Android development build on a phone.

```bash
cd apps/mobile
npm install
npx expo start
```

Scan the QR code with Expo Go. By default the app calls the deployed services over HTTPS:

| Service | Default | Override |
| --- | --- | --- |
| Core API | `https://avela.stei.fun` | `EXPO_PUBLIC_API_URL` |
| Integration service | `https://avela-int.stei.fun` | `EXPO_PUBLIC_INTEGRATION_URL` |

To use services running on the laptop, start them with `--host 0.0.0.0` and run, for example, `EXPO_PUBLIC_API_URL=http://192.168.1.10:8000 npx expo start`.

Until the `avela-int.stei.fun` hostname exists, start a quick tunnel to the integration service and point the app at it: `EXPO_PUBLIC_INTEGRATION_URL=https://<name>.trycloudflare.com npx expo start --clear` (steps in [services/integration/README.txt](../../services/integration/README.txt)).

## Demo Accounts

| Username | Role | Facility |
| --- | --- | --- |
| `warga1`, `warga2` | Resident | - |
| `petugas1` | Staff | Puskesmas Simulasi Avela A, Pekanbaru |
| `petugas2` | Staff | Klinik Simulasi Avela B, Palangka Raya |
| `petugas3` | Staff | Puskesmas Simulasi Avela C, Bandung |

The password is the `AVELA_DEMO_PASSWORD` set on the core; it is given with the submission, not stored here. While the core runs with `AVELA_DEMO_LOGIN=1`, Masuk lists these five accounts under "Masuk cepat" for one-tap sign-in. Signed out, the app shows only Masuk and Darurat, because every data route needs a sign-in token.

## Test

```bash
npm test
```

Jest with `jest-expo`. Tests live in `__tests__/`.

## Release APK

The release build is an APK from EAS (C-11), with the Avela icon, adaptive icon, and splash in `assets/` and the HTTPS URLs set in `eas.json`. The EAS project is `@riantamaputra/avela` (its ID is in `app.json`). The Android keystore lives on Expo's servers, so every later build is signed with the same key and installs over the earlier APK; raise `version` and `android.versionCode` in `app.json` before a new build.

```bash
npx eas-cli@latest login                     # the owner's Expo account
npx eas-cli@latest build -p android --profile production
```

`eas.json` bakes both HTTPS URLs into the APK, and the app reads them at run time: until `https://avela-int.stei.fun/health` answers, every partner section says the data is unavailable, and once it answers, the same APK shows the partner data without a rebuild. Download the APK from the build page and name it after the release tag, `avela-v<version>.apk` (for example `avela-v0.2.0.apk`, D-47). It installs on Android only; an iPhone runs the app through Expo Go. On an Android phone, check that the app reaches `https://avela.stei.fun/api/health` and `https://avela-int.stei.fun/health`, run the functional table in `docs/TESTING_REPORT.md`, then attach the APK to a GitHub Release on `veinsan/avela`: the landing page's APK button opens the latest release.

## Structure

```text
App.js                     Providers and the navigator
src/config.js              Service URLs (HTTPS by default)
src/services/ApiService.js The only module that calls the network
src/context/               Session (AuthContext) and chosen pilot area (AreaContext)
src/navigation/            Stack and tab navigation; tabs by role on a floating glass bar
src/screens/               One file per screen
src/components/            ui.js (shared components), GlassBar.js (tab bar material),
                           EmergencyButton.js, ReportParts.js, PartnerSection.js
src/hooks/useLoad.js       Loading, error, and refresh state for a screen
src/theme/index.js         Tokens and fonts mirrored from docs/DESIGN.md (D-37)
src/utils/                 format.js (labels, WIB times, validation), log.js
assets/                    App icon and splash; icons3d/ and illustrations/ from Figma
```

No API key ships in the app. Partner data comes through the integration service, which holds the keys.
