# API and Integration Contracts

**Updated:** 10 December 2026. Base URL after deployment: `https://avela.stei.fun`. Application endpoints use the prefix `/api/v1`. The built endpoints are also listed in `services/core/README.md`; FastAPI serves the OpenAPI document at `/api/openapi.json`, Redoc themed like the landing at `/api/docs`, Swagger UI at `/api/swagger`, and liveness at `/api/health`. The class tunnel forwards only `/api/*` to the gateway; other paths on the hostname go to the server panel.

## Conventions

- JSON bodies; timestamps in UTC ISO-8601; server-generated opaque IDs.
- App users send `Authorization: Bearer <token>`. Other groups and the integration service send `X-API-Key`. Every data route needs one of the two; only `/api/health`, `/api/v1/auth/login`, and `/api/v1/auth/demo` are open (D-42). OpenAPI declares the token as the `HTTPBearer` scheme and the key as `APIKeyHeader`, so Swagger UI's Authorize button takes either.
- State-changing report actions send `expectedVersion`. A stale version returns `409 VERSION_CONFLICT`.
- A resource the caller may not see returns `404 NOT_FOUND`.
- Lists take `limit` (1-50, default 20) and `offset`.

Every error has this shape:

```json
{
  "error": {
    "code": "VERSION_CONFLICT",
    "message": "The resource changed or is not in a valid state for this action.",
    "requestId": "9f1c0f6e-demo",
    "retryable": false
  }
}
```

Codes in use: `INVALID_CREDENTIALS`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_REVIEWER`, `NOT_FOUND`, `VALIDATION_FAILED`, `UNKNOWN_FACILITY`, `UNKNOWN_AREA`, `IDEMPOTENCY_CONFLICT`, `VERSION_CONFLICT`, `REPORT_NOT_RESPONDED`, `RATE_LIMITED`.

## Built Core Endpoints

| Method and path | Caller | Behavior |
| --- | --- | --- |
| `GET /health` | Anyone | Liveness |
| `POST /api/v1/auth/login` | Anyone | Returns a bearer token valid for 12 hours |
| `POST /api/v1/auth/demo` | Anyone, only while `AVELA_DEMO_LOGIN=1` | One-tap sign-in by username for the five demo accounts, never `uji-mitra`; `404` when off; rate limited like login (D-43) |
| `GET /api/v1/me` | Signed in | Own profile, role, and facilities |
| `POST /api/v1/reports` | Resident | Creates a report; requires the `Idempotency-Key` header |
| `GET /api/v1/reports` | Resident | Own reports |
| `GET /api/v1/reports/{id}` | Owner or facility staff | Detail with the event timeline |
| `POST /api/v1/reports/{id}/updates` | Owner | Adds information; a reply to an information request returns the report to review |
| `POST /api/v1/reports/{id}/cancel` | Owner | Cancels a report that is still `submitted` |
| `GET /api/v1/staff/reports?state=` | Staff | Queue for the caller's facilities |
| `POST /api/v1/staff/reports/{id}/claim` | Staff | `submitted` to `in_review` |
| `POST /api/v1/staff/reports/{id}/information-requests` | Reviewer | `in_review` to `awaiting_information` |
| `POST /api/v1/staff/reports/{id}/responses` | Reviewer | Publishes a response with a disposition; `in_review` to `responded` |
| `POST /api/v1/staff/reports/{id}/close` | Reviewer | `responded` to `closed` |
| `POST /api/v1/staff/results` | Facility staff | Drafts a result for a responded report |
| `POST /api/v1/staff/results/{id}/publish` | Facility staff | Publishes the draft |
| `POST /api/v1/staff/results/{id}/corrections` | Facility staff | Drafts a correction of the latest published version as version + 1; `409` when the result is a draft, already corrected, or has an open correction (A-31) |
| `GET /api/v1/staff/results?reportId=` | Facility staff | Every version of the report's results, drafts included |
| `GET /api/v1/results`, `GET /api/v1/results/{id}` | Owner (published only) or facility staff | The list holds the latest published version of each result; a detail carries `version`, `previousId`, `supersededBy`, and `history` (earlier versions, newest first) |
| `GET /api/v1/areas` | Signed in, or key with `areas:read` | Lists the three pilot areas |
| `GET /api/v1/areas/{areaId}/advisory` | Signed in, or key with `areas:read` | Latest snapshot with freshness, `ageMinutes`, the ISPU reference category, and the 7-day `communitySignal` |
| `PUT /api/v1/internal/areas/{areaId}/snapshot` | Integration service, scope `snapshots:write` | Stores a snapshot (A-23) |
| `GET /api/v1/guidance` | Signed in, or key with `guidance:read` | Guidance items with source, version, and review status, plus emergency contacts (D-33) |
| `GET /api/v1/public/areas` | Peer key, scope `areas:read` | Same data as `/areas` (A-25) |
| `GET /api/v1/public/areas/{areaId}/advisory` | Peer key, scope `areas:read` | Same data as `/areas/{areaId}/advisory` (A-25) |
| `GET /api/v1/public/areas/{areaId}/health-signal?days=7` | Peer key, scope `signal:read` | Daily report counts and totals per disposition; `days` 1 to 30 (A-25) |
| `GET /api/v1/public/guidance` | Peer key, scope `guidance:read` | Avela's own guidance items with sources; no peer data (A-25) |
| `GET /api/v1/facilities?areaId=` | Signed in, or key with `areas:read` | Simulated facility directory with area, services, and opening schedule (A-30) |
| `GET /api/v1/facilities/{id}` | Signed in, or key with `areas:read` | One facility (A-30) |

Snapshot push body, with illustrative values. `isSynthetic` marks a hand-made test push; `value` may be null for a provider gap; `retrievedAt` more than 5 minutes in the future is rejected.

```json
{
  "provider": "open-meteo",
  "modelDomain": "cams_global",
  "retrievedAt": "2026-11-20T02:00:00Z",
  "attributions": ["Open-Meteo", "CAMS"],
  "isSynthetic": false,
  "points": [{"validAt": "2026-11-20T02:00:00Z", "value": 41.2}]
}
```

Report body, with fictional values. `areaId` is required (A-24):

```json
{
  "areaId": "pekanbaru",
  "facilityId": "demo-facility-001",
  "complaint": "Keluhan fiktif untuk pengujian",
  "onsetAt": "2026-11-10T03:00:00Z",
  "course": "unchanged",
  "additionalContext": "Riwayat fiktif",
  "consentVersion": "demo-v1"
}
```

The facility must belong to the chosen area, otherwise `422 UNKNOWN_FACILITY`. `course` is `better`, `unchanged`, or `worse`. `disposition` is `self_care`, `remote_follow_up`, or `onsite_assessment`.

## Response Shapes

### Facility

```json
{
  "id": "demo-facility-002",
  "name": "Klinik Simulasi Avela B",
  "areaId": "palangka-raya",
  "areaName": "Palangka Raya",
  "services": ["Pemeriksaan umum", "Konsultasi dokter"],
  "schedule": [{"day": "fri", "hours": "08:00-16:00"}, {"day": "sat", "hours": null}, {"day": "sun", "hours": null}],
  "isSimulated": true
}
```

`schedule` lists Monday to Sunday (shortened above). `hours` is `HH:MM-HH:MM` in WIB, `closed`, or null when unknown; a null `schedule` means nothing is known.

### Advisory response

Illustrative values, not a captured response.

```json
{
  "areaId": "pekanbaru",
  "areaName": "Pekanbaru",
  "dataKind": "model_forecast",
  "provider": "open-meteo",
  "modelDomain": "cams_global",
  "pollutant": "pm2_5",
  "unit": "ug/m3",
  "retrievedAt": "2026-11-20T02:00:00Z",
  "freshness": "fresh",
  "ageMinutes": 25,
  "current": {"validAt": "2026-11-20T02:00:00Z", "value": 41.2},
  "category": {"standard": "ISPU reference (Permen LHK P.14/2020)", "basis": "24h_mean_forecast", "label": "Sedang", "mean24h": 38.7},
  "series": [{"validAt": "2026-11-20T02:00:00Z", "value": 41.2}],
  "communitySignal": {"days": 7, "reportCount": 12, "suppressed": false},
  "attributions": ["Open-Meteo", "CAMS"],
  "isSynthetic": false
}
```

`freshness` is `fresh` up to 2 hours after `retrievedAt`, `stale` after that, and `unavailable` when no snapshot exists; in that case `current`, `series`, and `category` are null. `category.label` places `mean24h`, the mean of the forecast values valid in the last 24 hours, in the PM2.5 bands of Permen LHK P.14/2020 (D-29); it is null with fewer than 18 values. `communitySignal` is filled even when no snapshot exists; a count from 1 to 4 is null with `suppressed: true`.

### Exposure context on a report

Built in A-24. Every report response carries `areaId`, `exposureContext`, and `exposureContextReason`; reports created before A-24 have all three null. Every report response also names its reviewer with `reviewerId` and `reviewerName` (null until a staff member claims it), so the app shows who claimed it and which actions the signed-in staff member may take.

```json
{
  "exposureContext": {
    "areaId": "pekanbaru",
    "windowStart": "2026-11-19T20:00:00Z",
    "windowEnd": "2026-11-20T02:10:00Z",
    "meanPm25": 38.4,
    "peakPm25": 52.0,
    "points": 7,
    "unit": "ug/m3",
    "provider": "open-meteo",
    "dataKind": "model_forecast",
    "retrievedAt": "2026-11-20T02:00:00Z"
  },
  "exposureContextReason": null
}
```

The window runs from `onsetAt` to submission, limited to the last 48 hours. With no snapshot point in the window, `exposureContext` is null and `exposureContextReason` is `no_snapshot`.

### Health signal response

```json
{
  "areaId": "pekanbaru",
  "days": 7,
  "daily": [
    {"date": "2026-11-19", "reportCount": 6, "suppressed": false},
    {"date": "2026-11-20", "reportCount": null, "suppressed": true}
  ],
  "dispositions": {"self_care": 5, "remote_follow_up": null, "onsite_assessment": 6},
  "suppressionRule": "Counts from 1 to 4 are hidden.",
  "isSynthetic": true
}
```

Dates are calendar days in WIB. Cancelled reports are not counted. A hidden count is null, never zero.

## Peer Access

- Each group gets one key, created with a command on the STB and shown once. The core stores its hash, the group name, and its scopes.
- Default scopes for a peer: `areas:read`, `signal:read`, `guidance:read`. Only the integration service has `snapshots:write`.
- A missing or unknown key returns `401 UNAUTHENTICATED`. A key without the scope returns `403 FORBIDDEN`.
- One test account, the resident `uji-mitra`, is shared with peers so they can try the app-user endpoints. Its password (`AVELA_PEER_TEST_PASSWORD`) is separate from the demo accounts'.
- Peers request a key and report problems as GitHub issues on `veinsan/avela`. The steps, limits, and example requests are in `services/core/README.md`; the written agreement with Veriqu and FlowGanic is its "Partner Agreements" section.

## Integration Service Endpoints

Base URL `https://avela-int.stei.fun` once that hostname exists (D-34); until then a quick tunnel serves Expo Go. The app calls these; the service calls the peers.

| Endpoint | Function | Notes |
| --- | --- | --- |
| `GET /areas/{areaId}/cafes` | Cafes from Veriqu's directory in the kecamatan the area maps to (`bandung` to Coblong), at most 5, those with opening hours first | Shown in Panduan with OpenStreetMap attribution (D-41) |
| `GET /areas/{areaId}/waste` | FlowGanic's managed waste per waste type, summed over the RW the area maps to, and the processors that serve those RW (`processors`) | Waste card on Beranda; drop-off list under the "Jangan membakar sampah" card in Panduan (D-41) |
| `GET /guidance/recipes` | Veriqu's non-coffee drinks that carry a recipe, best rated first, at most 5 | Recipe showcase on Beranda and recipe section in Panduan; no area needed |
| `GET /health` | Liveness, whether the push job is on, and the last push result | Built (A-07) |

The partner endpoints always answer `200` with `{source, retrievedAt, freshness, isMock, data}`. `freshness` is `fresh`, `stale` (the partner failed and this is the last good answer, with its original `retrievedAt`), or `unavailable` (`data` is null). An area the partner does not cover also carries `covered: false`. `isMock` is true while the adapter reads its fixture (D-35). An upstream call is abandoned after 10 seconds. A good answer is reused for 10 minutes, so app traffic reaches a peer at most once per answer in that window (D-46).

```json
{"source": "FlowGanic", "retrievedAt": "2026-11-20T02:00:00Z", "freshness": "fresh", "isMock": true,
 "data": {"areaId": "bandung", "period": null, "items": [{"wasteType": "organik", "volumeKg": 48.0}],
          "processors": [{"id": "bsf-lebak", "name": "Rumah Maggot BSF Lebak Siliwangi", "wasteTypes": ["organik"],
                          "capacityKgPerDay": 120}]}}
```

Avela calls FlowGanic's `/rekap` without `dari` and `sampai`, so the recap covers every confirmed pickup and `period` is null. Veriqu cafe `data` is a list of `{id, name, address, district, openingHours, wifi}`; a missing address or opening hours is null. Recipe `data` is a list of `{id, name, description, ratingSummary: {average, count}, recipe: {servings, ingredients, steps}}`; `average` is null while Veriqu has no review and `count` is null unless `VERIQU_API_KEY` is set and Veriqu has at least 5 reviews. A processor is `{id, name, wasteTypes, capacityKgPerDay}`; only those serving a mapped RW are listed. The scheduled job pushes one snapshot per area to the core every 60 minutes, with two past days and two forecast days (96 hourly points); it runs only when `AVELA_SNAPSHOT_KEY` is set.

## Peer Integrations

The two groups are fixed by the DDD paper (D-23); the features follow their APIs (D-41). Public APIs such as Open-Meteo do not count.

| Group | Their context | What Avela takes | Translation in the adapter | Feature in the app |
| --- | --- | --- | --- | --- |
| Veriqu (`veriqu.stei.fun`) | Direktori Kafe | Cafes in Kota Bandung from OpenStreetMap | Cafe to indoor place: name, address, kecamatan, opening hours, Wi-Fi | Indoor places in Panduan |
| Veriqu (`veriqu.stei.fun`) | Menu | Non-coffee drinks with a recipe and a rating | Product to recipe: name, description, rating summary, servings, ingredients, steps | Recipe showcase on Beranda, recipe section in Panduan |
| FlowGanic (`kononkatanya.stei.fun`) | Analitik dan Pelaporan | Aggregate managed waste per RW and waste type | Their RW ids (`rw05-lebak-siliwangi`, `rw07-lebak-gede`, `rw03-dago`) to `bandung`; `terkelola_kg` summed per waste type; `/pengolah` filtered to the processors serving those RW | Waste card in the environment part of Beranda; drop-off list in Panduan |

No resident data is sent to either group. The written agreement (endpoints, fields, call limits, contacts) is the "Partner Agreements" section of `services/core/README.md`. Avela sends `GET https://veriqu.stei.fun/api/cafes?perPage=5&sort=-opening_hours,name&filter=area='Coblong'` and `GET https://veriqu.stei.fun/api/products?filter=category='non-kopi'&sort=-rating&perPage=20` (both public; with `VERIQU_API_KEY` set, every Veriqu call carries it and `GET /signals/products/{id}` adds the review count), `GET https://kononkatanya.stei.fun/api/rekap?wilayah_id=<rw>` once per RW, and `GET https://kononkatanya.stei.fun/api/pengolah` once, with `X-API-Key`. FlowGanic allows 5 requests a second per IP (burst 20). With a base URL unset, the adapter reads a fixture in the peer's own response shape (`services/integration/fixtures`), labelled `isMock` (D-35).
