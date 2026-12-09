# Avela Core API

Core microservice of Avela, a mobile companion for residents in wildfire-smoke areas. It owns reports, staff review, examination results, pilot areas with pushed PM2.5 snapshots, the anonymous area health signal, guidance, and the simulated facility directory. FastAPI and SQLite in Docker on the class set-top box (STB). Coursework for II3160 and II3140, ITB, class K01. All accounts, facilities, and cases are fictional; Avela does not diagnose.

This README is the backend documentation (architecture, endpoints, access, example requests, partner agreements). It stays in Markdown so it always matches the code (D-45).

## Base URL and Documentation

| Item | Value |
| --- | --- |
| Base URL | `https://avela.stei.fun/api/v1` |
| API docs (Redoc) | `https://avela.stei.fun/api/docs` |
| Swagger UI (try requests) | `https://avela.stei.fun/api/swagger` |
| OpenAPI | `https://avela.stei.fun/api/openapi.json` |
| Liveness | `https://avela.stei.fun/api/health` |
| Auth | `Authorization: Bearer <token>` for app users; `X-API-Key` for other groups' servers |
| Issues | GitHub issues on `veinsan/avela`; first reply within 24 hours |

API Registry row: group `avela`, class K01, theme Health & Wellbeing, base URL `https://avela.stei.fun/api`, documentation `https://avela.stei.fun/api/docs`, auth `X-API-Key` and Bearer JWT, status Online.

## Architecture

```text
 Avela app (Expo APK) ---- Bearer JWT ----+
                                          v
 Other groups' servers -- X-API-Key --> Cloudflare Tunnel (avela.stei.fun, /api/*)
                                          |
                    STB (Docker) ---------+--------------------------------+
                    | gateway: Nginx, rate limits, 64 MB / 0.25 CPU        |
                    | core: FastAPI + SQLite volume, 256 MB / 0.5 CPU      |
                    | tunnel: cloudflared, 64 MB / 0.25 CPU                |
                    +------------------------------------------------------+
                                          ^
 Integration service (owner's laptop, off the STB) -- PUT snapshot, X-API-Key snapshots:write
   Open-Meteo PM2.5; Veriqu cafes and recipes; FlowGanic waste recap and drop-off places
```

The core never calls an outside API. The integration service pulls Open-Meteo every 60 minutes and pushes one snapshot per area; it also adapts the Veriqu and FlowGanic services for the app ([README.txt](../integration/README.txt)). The database port is never exposed.

## Getting Access

Every data route needs either an `X-API-Key` (peer groups) or a Bearer token from sign-in (the Avela app). Only `/api/health`, `/auth/login`, and `/auth/demo` are open.

1. **Peer group key:** open a GitHub issue on `veinsan/avela` titled `API key: <group>` with your group name, class, and contact. We create one key per group (`veriqu`, `flowganic`) with the scopes `areas:read signal:read guidance:read` and send it privately, so one group's key can be revoked without touching the other. It is shown once; we store only its hash. A leaked key is revoked and replaced.
2. **Test account:** a resident account `uji-mitra` lets you try the app-user endpoints. Its password is sent with your key; it is separate from our demo accounts.

A missing or unknown key returns `401 UNAUTHENTICATED`; a key without the scope returns `403 FORBIDDEN`. `areas:read` covers `/areas`, advisories, and `/facilities`; `guidance:read` covers `/guidance`; `signal:read` covers the health signal. A peer key never reads reports, identities, or results.

To try requests in Swagger UI (`/api/swagger`), press **Authorize** and paste a sign-in token under `HTTPBearer` (without the word Bearer) or a group key under `APIKeyHeader`. A token comes from `POST /api/v1/auth/login`, or from `/auth/demo` while one-tap sign-in is on.

## Limits

| Limit | Value |
| --- | --- |
| Requests per client IP | 10 per second, burst 20; then `429 RATE_LIMITED` |
| Logins per client IP | 5 per minute, burst 5 |
| Session token | 12 hours |
| Request body | 64 KB |
| List paging | `limit` 1 to 50 (default 20), `offset` |
| Security headers | Every answer carries `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer` |

## Endpoints (`/api/v1`)

| Method and path | Actor | Purpose |
| --- | --- | --- |
| `GET /health`, `GET /api/health` (no `/v1`) | Anyone | Liveness |
| `POST /auth/login` | Anyone | Returns a bearer token valid for 12 hours |
| `POST /auth/demo` | Anyone, only while `AVELA_DEMO_LOGIN=1` | One-tap sign-in by username for the five demo accounts, never `uji-mitra`; `404` when off |
| `GET /me` | Signed in | Own profile, role, facilities |
| `POST /reports` | Resident | Submit report; requires `Idempotency-Key` header |
| `GET /reports`, `GET /reports/{id}` | Resident (own) / facility staff | List and detail with event timeline and exposure context |
| `POST /reports/{id}/updates` | Owner | Add information; replying to an information request returns the case to review |
| `POST /reports/{id}/cancel` | Owner | Cancel before review |
| `GET /staff/reports?state=` | Staff | Queue for own facilities, oldest first |
| `POST /staff/reports/{id}/claim` | Staff | `submitted` to `in_review` |
| `POST /staff/reports/{id}/information-requests` | Reviewer | `in_review` to `awaiting_information` |
| `POST /staff/reports/{id}/responses` | Reviewer | Publish response, `in_review` to `responded` |
| `POST /staff/reports/{id}/close` | Reviewer | `responded` to `closed` |
| `POST /staff/results`, `POST /staff/results/{id}/publish` | Facility staff | Draft and publish result linked to a responded report |
| `POST /staff/results/{id}/corrections`, `GET /staff/results?reportId=` | Facility staff | Draft a correction as a new version; list a report's result versions |
| `GET /results`, `GET /results/{id}` | Owner (published) / facility staff | Latest published versions; detail with version history |
| `GET /areas` | Signed in, or key with `areas:read` | The three pilot areas |
| `GET /areas/{areaId}/advisory` | Signed in, or key with `areas:read` | Latest PM2.5 snapshot: freshness (`fresh` up to 2 h, then `stale`; `unavailable` if none), ISPU reference category, 7-day community signal |
| `GET /guidance` | Signed in, or key with `guidance:read` | Protection guidance with sources and review status, emergency contacts |
| `GET /facilities?areaId=`, `GET /facilities/{id}` | Signed in, or key with `areas:read` | Simulated facility directory with services and schedule |
| `GET /public/areas`, `GET /public/areas/{areaId}/advisory` | `X-API-Key` with `areas:read` | Areas and advisory for peer groups |
| `GET /public/areas/{areaId}/health-signal?days=7` | `X-API-Key` with `signal:read` | Anonymous report counts per day and disposition; counts 1 to 4 are null |
| `GET /public/guidance` | `X-API-Key` with `guidance:read` | Guidance for peer groups |
| `PUT /internal/areas/{areaId}/snapshot` | `X-API-Key` with `snapshots:write` | Integration service pushes a snapshot |

Area IDs: `pekanbaru`, `palangka-raya`, `bandung`. Full request and response schemas are at `/api/docs`.

## Example Requests

Liveness, the only route that needs no key or token besides sign-in:

```bash
curl https://avela.stei.fun/api/health
```

Smoke advisory for Bandung with a group key. The same call without a key answers `401 UNAUTHENTICATED`:

```bash
curl -H "X-API-Key: $AVELA_KEY" https://avela.stei.fun/api/v1/public/areas/bandung/advisory
```

Area health signal for the last 7 days (peer key):

```bash
curl -H "X-API-Key: $AVELA_KEY" "https://avela.stei.fun/api/v1/public/areas/pekanbaru/health-signal?days=7"
```

```json
{
  "areaId": "pekanbaru",
  "days": 7,
  "daily": [{"date": "2026-11-20", "reportCount": null, "suppressed": true}],
  "dispositions": {"self_care": 0, "remote_follow_up": null, "onsite_assessment": 0},
  "suppressionRule": "Counts from 1 to 4 are hidden.",
  "isSynthetic": true
}
```

Sign in and submit a report as a resident:

```bash
TOKEN=$(curl -s -X POST https://avela.stei.fun/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"username": "uji-mitra", "password": "<password>"}' | python -c "import sys,json;print(json.load(sys.stdin)['accessToken'])")
curl -X POST https://avela.stei.fun/api/v1/reports -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -H "Idempotency-Key: uji-$(date +%s)" \
  -d '{"areaId": "pekanbaru", "facilityId": "demo-facility-001", "complaint": "Keluhan fiktif untuk uji",
       "onsetAt": "2026-11-20T01:00:00Z", "course": "unchanged", "consentVersion": "demo-v1"}'
```

Retrying with the same `Idempotency-Key` and body returns the same report (`200`); a different body under that key returns `409 IDEMPOTENCY_CONFLICT`. The same token reads the app's data routes, for example:

```bash
curl -H "Authorization: Bearer $TOKEN" https://avela.stei.fun/api/v1/areas/pekanbaru/advisory
```

## Errors

Every error has the shape `{"error": {"code", "message", "requestId", "retryable"}}`. State changes take `expectedVersion`; a stale version returns `409 VERSION_CONFLICT`. Another person's resource returns `404 NOT_FOUND`. Codes: `INVALID_CREDENTIALS`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_REVIEWER`, `NOT_FOUND`, `VALIDATION_FAILED`, `UNKNOWN_AREA`, `UNKNOWN_FACILITY`, `IDEMPOTENCY_CONFLICT`, `VERSION_CONFLICT`, `REPORT_NOT_RESPONDED`, `RATE_LIMITED`.

## Partner Agreements

Written agreement between Avela (`k01-avela`), Veriqu (`k01-Veriqu`, `https://veriqu.stei.fun/api`, docs at `/api/docs/`), and FlowGanic (`k01-kononkatanya`, `https://kononkatanya.stei.fun/api`, docs at `/api/docs`). The terms were set with both groups on 8 and 9 December 2026 and are recorded here on 10 December: the endpoints each side uses, the data format, the call limits, and the contacts. Veriqu and FlowGanic keep the same terms in their own READMEs. The features follow the partners' real APIs (D-41); both partners cover Kota Bandung only.

### Contacts

| Group | Contact | Channel |
| --- | --- | --- |
| Avela | Riantama Putra (core, keys, integration service), Mishael Gilland (app) | GitHub issues on `veinsan/avela`, first reply within 24 hours |
| Veriqu | Shafy | GitHub issues on `nafhansa/Veriqu` |
| FlowGanic | Bryant | GitHub issues on `tepchu/FlowGanic` |

Keys and the `uji-mitra` password travel only by direct message, never in an issue, a commit, or a screenshot.

### What Avela Uses from the Partners

Avela's integration service makes these calls; the app never calls a partner directly and holds no partner key.

| Term | Veriqu | FlowGanic |
| --- | --- | --- |
| Endpoints | `GET /cafes?perPage=5&sort=-opening_hours,name&filter=area='Coblong'`; `GET /products?filter=category='non-kopi'&sort=-rating&perPage=20`; `GET /signals/products/{id}` for the drinks read, until five recipes are found | `GET /rekap?wilayah_id=<rw>` for `rw05-lebak-siliwangi`, `rw07-lebak-gede`, and `rw03-dago`; `GET /pengolah` |
| Auth | Avela's Veriqu key in `X-API-Key` on every call (cafes and products are public; signals need the key) | Avela's FlowGanic key in `X-API-Key` (a partner key reads only `/wilayah`, `/pengolah`, `/rekap`) |
| Fields read | Cafe `id`, `name`, `address`, `area`, `opening_hours`, `wifi`; product `id`, `title`, `description`, `category`, `rating`, `recipe.porsi`, `recipe.bahan`, `recipe.langkah`; signal `avgRating`, `reviewCount` | Rekap `per_jenis.<jenis>.terkelola_kg`, summed per waste type over the three RW; processor `id`, `nama`, `menerima_jenis`, `kapasitas_kg_per_hari`, `melayani_wilayah` |
| Shown in the app | Panduan for Bandung: up to five cafes as indoor places, with the OpenStreetMap attribution; Beranda and Panduan: up to five drink recipes with their rating | Beranda for Bandung: managed waste per type; Panduan: drop-off places that serve those RW |
| Call limit | Each answer is reused for 10 minutes whatever the app traffic, so at most one refresh per answer in that window: 1 cafe call, and 1 product call plus the signal calls | The same 10-minute reuse: at most 4 calls per refresh (3 rekap, 1 pengolah), far under FlowGanic's limit of 5 requests a second per client, burst 20 |
| Partner down | Every call gives up after 10 seconds; the app gets the last good answer marked stale, or "Data mitra sedang tidak tersedia." while the rest keeps working | Same |
| Outside Bandung | The app says "Mitra ini baru mencakup wilayah Bandung." and makes no call | Same |

A fixture replaces a partner only when its base URL is unset, and then every answer says `isMock: true` (D-35). Both partners have been live since 8 December. No resident data is ever sent to a partner: the calls carry only the query parameters above.

### What the Partners Use from Avela

| Term | Veriqu | FlowGanic |
| --- | --- | --- |
| Key | `veriqu`, created 9 Dec, scopes `areas:read signal:read guidance:read` | `flowganic`, created 9 Dec, same scopes |
| Endpoints | Offered: `GET /api/v1/public/areas`, `/public/areas/{areaId}/advisory`, `/public/areas/{areaId}/health-signal?days=7`, `/public/guidance`, and `/areas`, `/facilities`, `/guidance` with the same key. Veriqu has not yet named the ones it calls | `GET /api/v1/areas`, `/areas/{areaId}/advisory`, `/guidance`, `/facilities` |
| Data format | JSON. Advisory: `areaId`, `freshness`, `ageMinutes`, `current {validAt, value}` in µg/m³, `category {label, mean24h}`, `series`, `communitySignal`. Health signal: `daily [{date, reportCount, suppressed}]`, `dispositions`; counts 1 to 4 are null. Guidance: items with source and review status. Facility: `id`, `name`, `areaId`, `services`, `schedule`, `isSimulated`. Full schemas at `/api/docs` | Same |
| Call limit | 10 requests a second per client IP, burst 20, then `429 RATE_LIMITED` | Same |
| Test account | `uji-mitra` (resident), password sent with the key | Same |
| Revocation | `python -m app.keys revoke veriqu` stops this key only | `python -m app.keys revoke flowganic` stops this key only |

A peer key never reads reports, identities, or results, and no Avela answer names a resident or links a report to a facility.

### Changes and Evidence

Either side announces a change to an endpoint or a field in the channel above before deploying it, and updates this agreement in the same change. Call logs and outage behavior recorded on 10 December are in [services/integration/README.txt](../integration/README.txt) under "Evidence".

## Run Locally

```bash
uv venv .venv && uv pip install --python .venv/Scripts/python.exe -r requirements-dev.txt
export AVELA_JWT_SECRET=$(python -c "import secrets;print(secrets.token_urlsafe(48))") AVELA_DEMO_PASSWORD=choose-a-demo-password
.venv/Scripts/python.exe -m app.seed
.venv/Scripts/python.exe -m uvicorn app.main:app --reload
```

Interactive docs: `http://127.0.0.1:8000/api/docs`. Tests: `.venv/Scripts/python.exe -m pytest -q`.

Demo accounts (password from `AVELA_DEMO_PASSWORD`): `warga1`, `warga2` (residents), `petugas1` (demo-facility-001, Pekanbaru), `petugas2` (demo-facility-002, Palangka Raya), `petugas3` (demo-facility-003, Bandung). Set `AVELA_PEER_TEST_PASSWORD` before seeding to create `uji-mitra`. With `AVELA_DEMO_LOGIN=1` the app's sign-in screen lists the five demo accounts for one-tap sign-in (`POST /api/v1/auth/demo` with only a username); `uji-mitra` always needs its password.

## Deploy on the STB

```bash
cd infra/stb && cp .env.example .env   # fill in secrets
docker compose up -d --build
docker compose exec core python -m app.seed   # rerun after every upgrade; it is idempotent
curl http://127.0.0.1:8081/health
```

After `git pull` changes `nginx.conf`, run `docker compose up -d --force-recreate gateway`, not `nginx -s reload`. The file is bind-mounted on its own, and the pull replaces it with a new file, so a running container keeps reading the old one. Check with `curl -sI http://127.0.0.1:8081/api/health`: the response must carry `Content-Security-Policy`.

Starting the service adds new columns to an existing database; the seed then fills facility details. Back up the database before an upgrade:

```bash
docker compose exec core python -c "import sqlite3; s=sqlite3.connect('/data/avela.db'); s.backup(sqlite3.connect('/data/backup.db'))"
docker compose cp core:/data/backup.db ./avela-$(date +%Y%m%d).db
```

Daily backups: `infra/stb/backup.sh` makes the same copy into `/root/avela-backups` and keeps seven days. Run it once by hand with `sh /www/apps/avela/infra/stb/backup.sh`, then add this line to root's crontab (`crontab -e`) so it runs every day at 03:00:

```text
0 3 * * * sh /www/apps/avela/infra/stb/backup.sh >> /var/log/avela-backup.log 2>&1
```

Restore a backup into the running database (SQLite's backup API also clears the write-ahead log), then restart:

```bash
docker compose cp ./avela-YYYYMMDD.db core:/data/restore.db
docker compose exec core python -c "import sqlite3; sqlite3.connect('/data/restore.db').backup(sqlite3.connect('/data/avela.db'))"
docker compose restart core
sleep 15 && curl http://127.0.0.1:8081/api/health   # the core needs a few seconds to start on the STB
```

## API Keys

Keys are created on the server, shown once, and stored as a SHA-256 hash:

```bash
docker compose exec core python -m app.keys create integration snapshots:write
docker compose exec core python -m app.keys create <group> areas:read signal:read guidance:read
docker compose exec core python -m app.keys list
docker compose exec core python -m app.keys revoke <group>
```

A report carries `areaId` (required; its facility must be in that area) and the exposure context frozen at submission: mean and peak forecast PM2.5 for the area from onset to submission, or null with `exposureContextReason: "no_snapshot"`.
