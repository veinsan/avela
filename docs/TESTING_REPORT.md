# Avela Testing Report

**Updated:** 10 December 2026. Source of the testing report PDF (C-10). Scenarios and IDs come from [TEST_PLAN.md](TEST_PLAN.md). A row is passed only when its test ran and passed; rows that need a phone stay open until the release APK (A-14).

## Environment

| Item | Value |
| --- | --- |
| Machine | Windows 11 laptop, Git Bash |
| Core and integration service | Python 3.13.17 (local), FastAPI 0.162.4, pytest 9.2.0 |
| Mobile | Node.js 26.13.0, Expo SDK 58, React Native 0.88.1, Jest 30.5.2 with `jest-expo` 58.0.15, Testing Library 14.1.0 |
| Deployed services | Core v0.2 on the STB at `https://avela.stei.fun/api`; integration service on the laptop, calling Veriqu and FlowGanic live |
| Release build | `avela-v0.2.0.apk` from the GitHub Release `v0.2.0` (EAS build `336ac140`, version 0.2.0, versionCode 1) |
| Data | Fictional accounts from `app.seed`; temporary SQLite databases for the automated suites |

## Automated Tests

| Suite | Command | Result on 10 Dec |
| --- | --- | --- |
| Core API | `services/core`: `.venv/Scripts/python.exe -m pytest -q` | 31 passed |
| Integration service | `services/integration`: `.venv/Scripts/python.exe -m pytest -q` | 24 passed |
| Mobile unit and component | `apps/mobile`: `npm test` | 48 passed; the opt-in API integration suite (3 tests) skipped |
| Mobile API integration | `apps/mobile`: `AVELA_IT_URL=... AVELA_IT_PASSWORD=... AVELA_IT_INTEGRATION_URL=... npm test -- api.integration` against a local core and integration service | 3 passed on 19 Nov; 24 requests reached the core |
| Android bundle | `apps/mobile`: `npx expo export --platform android` | Bundle built |

### Mobile Unit Tests (Jest)

| File | What it checks |
| --- | --- |
| `ApiService.test.js` | Bearer token sent; a 401 on a signed-in call signs out; a wrong password does not; timeout becomes a retryable `TIMEOUT`; a 5xx without JSON is retryable; `VERSION_CONFLICT` keeps its code; the idempotency key is sent; a partner outage becomes an unavailable envelope |
| `format.test.js` | Report state, disposition, freshness, and age labels; WIB times; missing values said in words, never zero; report and login validation; onset conversion; update markers; the example facility distance |
| `login.test.js` | A demo account signs in with one tap by username; with demo sign-in off on the server, the screen points to the password form |
| `navigation.test.js` | Residents get Beranda, Laporan, Fasilitas, Akun; staff get Antrean, Akun; signed out, only Masuk and Darurat; Masuk leaves the stack once signed in |
| `screens.test.js` | Partner outage collapses to one line; an uncovered area says so; source, mock, and stale labels; the emergency screen renders without data; forecast hours, legend, trend, and ISPU scale; today's hours in WIB keep unknown apart from closed; password reveal; timeline names; OpenStreetMap hours in Indonesian; a report needs a facility; drop-off places, recipes, the waste card, the partner badge and strip, and the recipe showcase, each with its outage state |
| `reportForm.test.js` | Empty form shows field errors and sends nothing; a retry after a network failure resends the same payload and idempotency key, keeps the typed values, and opens the new report |
| `staff.test.js` | Staff actions per state and per reviewer; draft, preview, and correction plan for results |

### API Integration Tests

`__tests__/api.integration.test.js` drives `ApiService.js` against running services, not mocks:

1. Lists areas, reads the advisory and facilities, submits a report, and resubmits with the same key: one report (T-06).
2. Staff claim; a second claim with the stale version gets `VERSION_CONFLICT` (T-09); staff ask, the resident replies, staff respond with onsite assessment and close.
3. Staff draft and publish a result; the owner reads it; `warga2` and `petugas2` get 404 for the report and the result (T-07, T-08).
4. Partner data arrives through the integration service envelope. On 19 Nov this ran on fixtures (`isMock: true`); the partners have been live since 8 Dec (see Live Checks).
5. An unreachable integration service gives an unavailable envelope instead of an error (T-15).

## Live Checks

| Date | Check | Result |
| --- | --- | --- |
| 9 Dec | Script against `https://avela.stei.fun/api` with demo sign-in: resident to staff flow, access rules, and the 401, 403, 404, 409, and 422 answers | 44 of 44 checks passed; its test report was closed afterwards |
| 9 Dec | Expo web walkthrough on the laptop against a local core and the live partners: Bandung, Beranda with PM2.5 and FlowGanic, Panduan with Veriqu cafes and recipes, `warga1` report, `petugas3` claim, response, result, update badge; then the integration service stopped | Every flow worked; partner sections said unavailable without a crash; the bugs below were found and fixed |
| 10 Dec | One live round of the partner adapters; log lines in `services/integration/README.txt` | Veriqu cafes and recipes and the FlowGanic recap came back fresh; Pekanbaru made no call; with FlowGanic unreachable the last good answer came back as stale |
| 10 Dec | Release APK `avela-v0.2.0.apk` (EAS build `336ac140`) checked without a device | Archive intact; universal (four ABIs); signed with APK Signature Scheme v2; `https://avela.stei.fun` and `https://avela-int.stei.fun` inside the Hermes bundle and no temporary tunnel URL; the public download from GitHub Releases has the same SHA-256. Runs on a device are still pending (rows below) |
| 10 Dec | HTTPS from the laptop | `/api/health`, `/api/docs`, `/api/swagger`, `/api/openapi.json` answer 200; `/api/v1/areas` without a key or token answers 401 |

## Functional Test Table

Run each row on the installed release APK against the deployed services (A-14). "Automated" rows already pass in the suites above; "Web 9 Dec" means the row was shown in the Expo web walkthrough. The device run confirms the screen.

| No | Feature | Steps | Test data | Expected | Actual | Result |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Login | Masuk, tap the account under "Masuk cepat", or type username and password | `warga1` | Resident tabs Beranda, Laporan, Fasilitas, Akun | Automated: one-tap sign-in and tab sets by role pass; Web 9 Dec | Device: pending |
| 2 | Login failure | Masuk with a wrong password | `warga1`, wrong password | "Nama pengguna atau kata sandi salah."; typed username kept | Automated: message mapping passes | Device: pending |
| 3 | Area choice | Beranda, Pilih wilayah, Bandung | - | Advisory for Bandung; no location permission prompt | Web 9 Dec | Device: pending |
| 4 | Advisory states | Open Beranda with no snapshot, a fresh one, and one older than 2 hours | Integration service stopped and started | "Data kualitas udara belum tersedia."; value with source and age; "Data tersimpan" | API states pass (T-02, T-03, T-31) | Device: pending |
| 5 | Report form validation | Laporan, Buat laporan, submit empty | - | Errors under each field; nothing sent | Automated: `reportForm.test.js`; Web 9 Dec | Device: pending |
| 6 | Report submit and retry | Fill the form, turn data off, send, turn data on, Kirim ulang | `warga1` | One report, "Terkirim, belum ditinjau" | Automated: same key and payload on retry; API idempotency passes | Device: pending |
| 7 | Exposure context | Open the new report | Snapshot pushed for the area | Mean and peak PM2.5, "Prakiraan wilayah, bukan dosis pribadi" | API passes (T-26, T-27); Web 9 Dec | Device: pending |
| 8 | Staff queue and claim | Sign in as staff, Antrean, open the report, Klaim laporan | `petugas3` for a Bandung report | State "Sedang ditinjau petugas", claimed by the signed-in staff member | Automated: API flow passes; Web 9 Dec | Device: pending |
| 9 | Information request and reply | Staff ask; resident replies in Detail Laporan | `petugas1`, `warga1` | Question shown to the resident; reply returns the report to review | Automated: API flow passes | Device: pending |
| 10 | Response and update marker | Staff respond with onsite assessment; resident opens the app | `petugas3`, `warga1` | Laporan tab badge; response with reviewer, time, disposition; Cari fasilitas | Marker rule passes; Web 9 Dec | Device: pending |
| 11 | Facility directory | Fasilitas, open Klinik Simulasi Avela B | - | Simulation label; Sabtu "Tidak diketahui", not "Tutup" | Automated: unknown versus closed passes | Device: pending |
| 12 | Result and correction | Staff publish, then correct; resident opens Hasil Pemeriksaan | `petugas3`, `warga1` | Version 2 shown, version 1 in history | API passes (T-34); Web 9 Dec | Device: pending |
| 13 | Cross-account access | Sign in as `warga2`, open `warga1`'s report link | `warga2` | Not found | Automated: 404 passes (T-07) | Device: pending |
| 14 | Peer API outage | Stop the integration service, open Beranda and Panduan | - | "Data mitra sedang tidak tersedia."; guidance and advisory still show | Automated: unavailable envelope passes (T-15); Web 9 Dec | Device: pending |
| 15 | Veriqu cafes and recipes | Bandung: Panduan; Beranda | - | Up to five cafes with "Sumber: Veriqu" and the OpenStreetMap attribution; up to five recipes with rating, ingredients, and steps | Live call 10 Dec; Web 9 Dec | Device: pending |
| 16 | FlowGanic recap and drop-off places | Bandung: Beranda; Panduan, "Jangan membakar sampah" | - | Managed waste per type with "Sumber: FlowGanic"; drop-off places with accepted waste types | Live call 10 Dec; Web 9 Dec | Device: pending |
| 17 | Emergency | Signed out, tap Darurat on Masuk | - | 119 and 112 with call buttons; works offline | Automated: renders without data | Device: pending |
| 18 | Session expiry | Wait 12 hours or revoke the token, open Laporan | `warga1` | Back to Masuk | Automated: 401 signs out | Device: pending |
| 19 | Large text, bright light, squint test | 200% font; screen outdoors; squint at each screen | - | Readable, no clipped text, status in words; only the yellow button stands out | Token contrast computed (all pairs pass) | Device: pending |
| 20 | Partner coverage | Pekanbaru: Beranda and Panduan | - | "Mitra ini baru mencakup wilayah Bandung."; no partner call | Automated: uncovered area passes | Device: pending |
| 21 | Account switch | Keluar, then one-tap sign-in to another account | `warga1`, then `petugas3` | The second account's tabs, not Masuk | Automated: Masuk leaves the signed-in stack | Device: pending |

## Bugs Found While Testing

| Found | Symptom | Cause | Fix |
| --- | --- | --- | --- |
| Integration test | Requests from the test never reached the local core | `babel-preset-expo` inlines `process.env.EXPO_PUBLIC_*` at build time, so changing it in a test does nothing | The test replaces the config module with `jest.doMock` |
| Integration test | `fetch` returned an empty response | `jest-expo` replaces `fetch` with a stub | The integration test uses a small `fetch` built on Node's `http` |
| Component tests | "render function has not been called" | Testing Library 14 made `render` asynchronous | Tests `await render(...)` |
| Integration service setup | `ImportError: An Application Control policy has blocked this file` | Windows Smart App Control blocked a DLL in a new virtual environment | Run with the core's environment; noted in `README.txt` |
| Code review | Area rows wrapped in a text element | A `View` inside `Text` breaks layout on Android | Rows wrapped in `View` |
| Web walkthrough, 9 Dec | After Keluar, a one-tap sign-in to another account stayed on Masuk | Masuk stayed in the signed-in stack | Masuk leaves the stack once signed in (`RootNavigator.js`), covered in `navigation.test.js` |
| Web walkthrough, 9 Dec | A failed token save failed the whole sign-in | The storage error was thrown to the screen | Sign-in continues; the failure goes to `logFailure` |
| Web walkthrough, 9 Dec | The form asked the resident to pick the only facility of the area | No default | The only facility is chosen automatically |
| Web walkthrough, 9 Dec | Veriqu opening hours showed raw OpenStreetMap syntax | No translation | `osmHours` reads them in Indonesian, for example "Setiap hari 08.00-22.00" |
| Web walkthrough, 9 Dec | The timeline repeated a role the name already carries; Panduan had two "Nomor darurat" buttons | Duplicated copy | The role is dropped when the name carries it; one emergency button |
| Review, 10 Dec | In Swagger UI every signed-in route answered 401 | The core read the token as a plain header parameter named Authorization, which Swagger UI never sends | The token is an `HTTPBearer` security scheme; `test_swagger_can_send_the_sign_in_token` |
| Review, 10 Dec | Every app request reached the partners, so a burst could exceed FlowGanic's 5 requests a second | No reuse of good answers | A good answer is reused for 10 minutes (D-46); covered by a test |

## Not Yet Run

Device checks (rows 1 to 21, T-18, T-24) on the release APK (A-14) against `https://avela.stei.fun` and `https://avela-int.stei.fun`, and the opt-in API integration suite against the live partners.
