AVELA INTEGRATION SERVICE
=========================

Avela's integration service for II3160 Tugas 3. It runs outside the set-top box,
on the owner's laptop (decision D-34). Its public name is
https://avela-int.stei.fun once that hostname exists in the class Cloudflare
account (see "Public URL"); the release APK is built against it. Until then a
quick tunnel gives Expo Go a temporary HTTPS URL.

What it does
------------
1. Environment context (conformist to Open-Meteo). Every 60 minutes it fetches
   the hourly PM2.5 forecast (domain cams_global, two past days and two forecast
   days) for the pilot areas Pekanbaru, Palangka Raya, and Bandung and pushes one snapshot
   per area to the core:
       PUT https://avela.stei.fun/api/v1/internal/areas/{areaId}/snapshot
       header X-API-Key, scope snapshots:write
   Valid time and retrieval time stay separate; a provider gap stays null.
   A failed fetch pushes nothing, so the core keeps serving its last snapshot
   and marks it stale after 2 hours.

2. Anticorruption layer for Veriqu (Direktori Kafe, veriqu.stei.fun).
   Asks the public GET /cafes for the kecamatan mapped to the area (bandung
   to Coblong, at most 5, those with opening hours first) and translates each cafe into an indoor
   place: name, address, kecamatan, opening hours, Wi-Fi. When VERIQU_API_KEY
   is set, every call to Veriqu sends it as X-API-Key.
   The same adapter also reads Veriqu's menu (GET /products, category
   non-kopi, best rated first, at most 5) and keeps the drinks that carry a
   recipe, as home recipes for Beranda and Panduan. With VERIQU_API_KEY it also
   asks the partner-only GET /signals/products/{id} for the review count.

3. Anticorruption layer for FlowGanic (Koordinasi Distribusi Sampah,
   kononkatanya.stei.fun). Asks GET /rekap once per RW mapped to bandung
   (rw05-lebak-siliwangi, rw07-lebak-gede, rw03-dago) with X-API-Key and sums
   terkelola_kg per waste type. It also asks GET /pengolah once and keeps the
   processors that serve a mapped RW (name, accepted waste types, capacity),
   returned as `processors` next to `items`. Other areas answer covered: false.

Endpoints (called by the Avela app)
-----------------------------------
GET /health                  liveness, push job on or off, last push result
GET /areas/{areaId}/cafes    Veriqu cafes for bandung
GET /guidance/recipes        Veriqu home recipes (no area)
GET /areas/{areaId}/waste    FlowGanic waste recap and processors for bandung

The partner endpoints always answer 200 with this envelope:

    {"source": "Veriqu", "retrievedAt": "2026-11-20T02:00:00Z",
     "freshness": "fresh", "isMock": false, "data": [...]}

freshness is fresh, stale (the partner failed; this is the last good answer),
or unavailable (no good answer yet; data is null). Every upstream call gives up
after 10 seconds. A good answer is reused for 10 minutes (FRESH_SECONDS in
app/partners.py), so app traffic never reaches a partner more than once per
answer in that window; restarting the service clears this cache. Each partner
call is logged with a timestamp, its result, and its duration; these log lines
are the request evidence for the README and the video (see "Evidence").

Agreements and mocks
--------------------
Veriqu and FlowGanic are the two groups named in Avela's DDD paper; the
features follow their real APIs (decision D-41). The written agreement with
both groups (endpoints, fields, call limits, contacts) is in
services/core/README.md, section "Partner Agreements". Set VERIQU_BASE_URL with
VERIQU_API_KEY, and FLOWGANIC_BASE_URL with FLOWGANIC_API_KEY, in .env to call
them live. With a base URL empty the adapter reads a fixture in fixtures/
shaped like that partner's own response, and every answer carries
isMock: true; the app shows "Data contoh (mock)".

No resident data is ever sent to a partner.

Run
---
Requirements: Python 3.12+, uv, Git Bash.

    cd services/integration
    uv venv .venv && uv pip install --python .venv/Scripts/python.exe -r requirements-dev.txt
    cp .env.example .env          # fill in AVELA_SNAPSHOT_KEY
    set -a; . ./.env; set +a
    .venv/Scripts/python.exe -m uvicorn app.main:app --port 8100

One push without the server:  .venv/Scripts/python.exe -m app.openmeteo
Tests:                         .venv/Scripts/python.exe -m pytest -q
Keep the call log as evidence: add  2>&1 | tee -a partner-calls.log  to the
uvicorn command (*.log files are not committed).

If Windows Smart App Control blocks a DLL in the new .venv (ImportError: "An
Application Control policy has blocked this file"), run the same commands with
the core's environment, which pins the same versions:
../core/.venv/Scripts/python.exe -m uvicorn app.main:app --port 8100

Public URL
----------
Students do not log in to the class Cloudflare account; the course assistant
adds tunnels. Ask for a second tunnel, k01-avela-int, with the public hostname
avela-int.stei.fun -> http://localhost:8100, and for its connector token. The
k01-avela tunnel runs on the STB, so its hostnames cannot reach the laptop;
never use its token here. Then run on the laptop:

    cloudflared tunnel --no-autoupdate run --token <TUNNEL_TOKEN_FOR_AVELA_INT>

Keep the token in .env or a password manager, never in Git. When the laptop is
off, the app shows partner sections as unavailable and the core keeps serving
the last snapshot with its age.

Until avela-int.stei.fun exists, a quick tunnel gives a temporary HTTPS URL
(it changes on every restart, so it serves Expo Go, not the release APK):

    cloudflared tunnel --url http://localhost:8100
    cd ../../apps/mobile && EXPO_PUBLIC_INTEGRATION_URL=<the trycloudflare URL> npx expo start

Evidence
--------
Live calls on 10 December 2026, times in WIB: one round of the adapters with
the keys from .env. Log lines as the service writes them:

2026-12-10T00:15:38+0700 INFO avela.partners partner=Veriqu key=veriqu:bandung result=ok ms=389 mock=False
2026-12-10T00:15:40+0700 INFO avela.partners partner=Veriqu key=veriqu:recipes result=ok ms=1655 mock=False
2026-12-10T00:15:42+0700 INFO avela.partners partner=FlowGanic key=flowganic:bandung result=ok ms=1610 mock=False

What the app received from those calls:

GET /areas/bandung/cafes     Veriqu, fresh, isMock false, 5 cafes (Point Coffee, MIXUE Dago, La Krema Coffee & Space, ...)
GET /guidance/recipes        Veriqu, fresh, isMock false, 5 recipes (Es Teh Leci, Wedang Jahe Sereh, Bandrek Susu, ...)
GET /areas/bandung/waste     FlowGanic, fresh, isMock false, organik 61.0 kg, 4 drop-off places
GET /areas/pekanbaru/waste   FlowGanic, unavailable, covered false (no call is made)

Outage check: FlowGanic answered once, then its base URL was pointed at a
closed local port. The next call failed and the app got the last good answer,
marked stale, with its original retrievedAt and the same data:

2026-12-10T00:15:58+0700 INFO avela.partners partner=FlowGanic key=flowganic:bandung result=ok ms=1062 mock=False
2026-12-10T00:16:00+0700 WARNING avela.partners partner=FlowGanic key=flowganic:bandung result=error ms=2030 error=URLError from http://127.0.0.1:9/api/rekap

The key= field is the cache key, not an API key. No key and no resident data
appears in these logs.

Data and attribution
--------------------
PM2.5: Open-Meteo Air Quality API, CAMS global model (about 45 km). It is a
regional model forecast, not a sensor reading. Free tier: under 10,000 calls a
day; this job makes 72 a day (one call per area per hour, three areas).
