# Decisions and Open Questions

**Updated:** 10 December 2026. Confirmed means the project owner said so or the assignment requires it. Proposed means the assistant recommends it and the owner has not objected or agreed yet.

## Confirmed

| ID | Decision | Basis | Consequence |
| --- | --- | --- | --- |
| D-01 | Product name is Avela. | Owner, 10 Nov | Use it for the app, repository, and Registry name. |
| D-02 | Project Markdown lives in `docs/`. Two root files are exceptions: `README.md` (repository front page) and `CLAUDE.md` (imports `docs/AGENTS.md`). | Owner, 10 Nov; exceptions approved 12 Nov | The local `project-setup/` copy was deleted on 20 Nov; nothing outside `docs/` holds project Markdown. |
| D-03 | Theme is Health & Wellbeing, in the wildfire-smoke (karhutla) context. | Owner, 10 Nov | Features serve health access, not fire detection. |
| D-04 | Residents are the primary users; facility staff support their journey. | Owner, 10 Nov | Resident screens come first in scope and design. |
| D-05 | Residents report symptoms, staff review them, and an onsite examination follows when needed. | Owner, 10 Nov | Photo attachments are out of scope. |
| D-06 | The primary workflow is remote review first, with onsite follow-up. | Owner authorized the core build on 11 Nov; the DDD paper and code use it | `services/core` implements this state machine. |
| D-07 | React Native (Expo) APK, core microservice in Docker on the STB, and integration with at least two other groups. | Assignment | See [COURSE_REQUIREMENTS.md](COURSE_REQUIREMENTS.md). |
| D-08 | Core stack: Python 3.12, FastAPI, SQLite in WAL mode, PyJWT, uv, pytest. The integration service uses the same stack. | Owner, 11 Nov; `services/core/requirements.txt` | No second backend language. |
| D-09 | [DESIGN.md](DESIGN.md) tokens are the baseline for implementation. | Owner requested the refinement on 10 Nov | Change tokens there first, then the app theme. |
| D-10 | PM2.5 is the pollutant shown. Values come from a provider forecast. | Owner, 10 Nov | A custom forecast model is out of scope. |
| D-11 | No real hospital or puskesmas is a partner. | Owner, 10 Nov | Facilities and staff are simulated and labelled in the app. |
| D-12 | The owner stages, commits, and pushes. The agent does so only when the owner asks in that message. | Project-setup rule; owner practice on 10 Nov | The agent ends each task with the Git commands to run. |
| D-13 | Open-Meteo Air Quality is the PM2.5 source. BMKG weather is optional. OpenAQ is not used in the MVP. | Evidence in [API_RESEARCH.md](API_RESEARCH.md) | Geocoding and device location are dropped: the resident picks a pilot area from a list (D-25). |
| D-14 | Pilot areas are Pekanbaru (primary) and Palangka Raya (secondary). Bandung is added by D-41. | Owner, 12 Nov | Seed data, BMKG codes, and facility samples cover both. |
| D-15 | Staff use role-gated screens inside the same APK. | Owner, 12 Nov | No separate web console. |
| D-16 | Each symptom report stores an exposure context: the area's PM2.5 forecast around symptom onset, frozen at submission. | Owner, 12 Nov | Staff see symptoms next to environmental context. |
| D-17 | The core publishes an area health signal to other groups: anonymous report counts per area. | Owner, 12 Nov | This is Avela's main offering in the API Registry. |
| D-18 | Class K01. Public core URL `https://avela.stei.fun`; integration service `https://avela-int.stei.fun`; tunnel name `k01-avela`. | Owner, 12 Nov; deck slides 12-13 | The Registry name `avela` still has to be reserved (A-22). |
| D-19 | Team: Mishael Gilland (18224005) and Riantama Putra (18224061). Riantama does the backend, integration, and mobile work. Mishael helps redesign the front end. | DDD paper cover; owner, 17 Nov | Mishael's commits come from the redesign; both present in the video. |
| D-20 | The STB core makes no outbound calls to public or peer APIs. The integration service pushes PM2.5 snapshots to it. | Deck slide 11; follows from D-16 and D-17 | The core serves the last pushed snapshot with its age. |
| D-22 | The DDD paper submitted on 16 November, `Makalah_DDD.docx`, is the source of truth for the domain, the bounded contexts, the partner groups, and the use cases. | Owner, 17 Nov | Every other document follows it; DOMAIN_MODEL is its English copy. |
| D-23 | The two partner groups are Veriqu (Katalog Produk) and FlowGanic (Koordinasi Distribusi Sampah). Veriqu's protective products, with rating summaries, appear inside the guidance. FlowGanic's managed waste volume per area and waste type appears in the environment section. Both go through an anticorruption layer in the integration service. | DDD paper, section B | FlowGanic's RW or kelurahan codes map to the pilot areas through an agreed code. Superseded in its features by D-41. |
| D-24 | The facility directory is Avela's own simulated list of facilities with services and opening schedule, served by the core. No peer provides it. | DDD paper, sections A and C | Labelled as simulation in the app (D-11). |
| D-25 | The resident picks the area from the pilot-area list. The app does not ask for location. | DDD paper, sections A and C | No location permission and no geocoding. |
| D-26 | A published examination result shows the staff member, the facility, the time, and the next steps. Only its owner reads it. A correction is stored as a new version. | DDD paper, section A | Result versioning is new work (A-31). |
| D-27 | Avela's open host service offers other groups the smoke advisory, the area health signal, and non-sensitive guidance. | DDD paper, sections A and B | The public facility endpoint is dropped. |
| D-21 | App users authenticate with a JWT bearer token. Other groups and the integration service use one `X-API-Key` each, stored hashed and limited by scope. | Deck slide 17 | A peer key never opens reports, identities, or results. |
| D-28 | The mobile app is JavaScript with the practicum pattern: React Context, `src/services/ApiService.js`, Jest with `jest-expo`. (Was P-01.) | Deck slides 22 and 24 name `ApiService.js` and the KatalogKu pattern; owner delegated the choice on 19 Nov | No TypeScript build step. |
| D-29 | The advisory shows a PM2.5 category that refers to ISPU: the 24-hour mean of the forecast points is placed in the Permen LHK P.14/2020 bands (Baik up to 15.5, Sedang up to 55.4, Tidak Sehat up to 150.4, Sangat Tidak Sehat up to 250.4, Berbahaya above). It is labelled "mengacu ISPU" and never called an official ISPU reading. With fewer than 18 hourly values in the last 24 hours the label stays null. (Was P-02; resolves Q-13.) | Lampiran I of the regulation, read 19 Nov ([REFERENCES](REFERENCES.md) S-08) | ISPU uses 24-hour station measurements; Avela has an hourly model forecast, so it is a reference only. |
| D-30 | The area health signal hides any count from 1 to 4 and sends it as null. Zero stays zero. (Was P-04.) | DDD paper section B: small counts are hidden | Applies to daily counts, disposition totals, and the 7-day community signal. |
| D-31 | The goal targets in [PRD.md](PRD.md) section 2 are the targets. (Was P-05.) | Owner delegated the choice on 19 Nov | G-01 to G-06 are measured as written. |
| D-32 | The paper's "agreed identity verification" works like this in the prototype: at the facility the resident shows the report in the app, staff confirm the name, and the result is drafted against that report, so its owner comes from the report. (Was P-06.) | DDD paper section A; no real identity check exists | A-31 needs no extra identity data. |
| D-33 | Guidance text is written from Kementerian Kesehatan publications on karhutla smoke, each item naming its source and marked "Belum ditinjau tenaga kesehatan". The emergency screen shows 119 (Kemenkes medical emergency service, 24 hours, free) and 112 (national emergency number). (Resolves Q-08.) | Sources S-09 and S-10 in [REFERENCES](REFERENCES.md), read 19 Nov | The text is coursework content, not clinically approved advice ([SAFETY_PRIVACY](SAFETY_PRIVACY.md)). |
| D-34 | The integration service runs on the owner's laptop and is published as `https://avela-int.stei.fun` through its own Cloudflare Tunnel hostname. The deck allows a laptop (slide 11). When the laptop is off, the app shows partner sections as unavailable and the core keeps serving the last snapshot with its age. (Resolves Q-10.) | Deck slides 11 and 21; no always-on host is available | The integration service holds the peer keys and the snapshot key in its own `.env`. On 10 Dec the `avela-int` hostname is not created yet; the course assistant adds tunnels (students do not log in), so it is requested from them. A quick tunnel serves Expo Go until then. The release APK already carries the URL, so it needs no rebuild once the hostname exists. |
| D-37 | The app uses one light palette, "udara terang", on the 60/30/10 rule: white `#FFFFFF` and its mist steps for 60%, slate ink `#16252D` for 30% (text, outlines, selection, active tab), and sun yellow `#FFC23D` for 10%, only as the fill of the one primary button on a screen. Type is Bricolage Grotesque for headings and the PM2.5 value and Onest for everything else, bundled with the app. Icons are Lucide outline icons at one stroke weight, always next to a label. Spot illustrations (welcome, login, empty reports) were generated in Figma and ship as PNG in `assets/illustrations`. Soft yellow steps (`accentSoft`, `accentWash`), a decorative sun-and-haze mark, 3D clay icons for entry points, grouped rows on white cards, and a floating tab bar add warmth; the full yellow stays the only action fill. Supersedes D-36. | Mishael, 20 Nov | DESIGN tokens, the theme module, `app.json`, and the icon and splash change together; T-24 checks the single theme. |
| D-38 | The PM2.5 category chip on Beranda is filled in its ISPU category color: Baik green (new `good` token), Sedang blue, Tidak Sehat amber (`warning`, since sun yellow is reserved for the primary button), Sangat Tidak Sehat red, Berbahaya ink. A five-segment ISPU scale under the chip marks the 24-hour mean. The forecast bars get a legend that states the highest value. Replaces the neutral outline chip of D-37. | Owner, 20 Nov: the category should read at a glance | The text label and "mengacu ISPU" stay; green never means a personal all-clear (DESIGN, Status Colors). |
| D-39 | Quieter surfaces within D-37: no gradients (the Akun sky backdrop is removed), no borders heavier than 1 unit, no card around lists (rows sit on the page with hairlines), flat mist cards and tiles without shadow, and no blue text (notices are mist with ink text; blue stays only as the ISPU Sedang color). Only the Beranda condition summary and the tab bar float. | Owner, 20 Nov: clean, minimalist, premium, easy to scan | The yellow wash, the single yellow button, and the ISPU colors of D-38 stay. |
| D-41 | The partners stay Veriqu and FlowGanic, whose domain is `kononkatanya.stei.fun`, and the features follow their real APIs. Both cover Kota Bandung only, so Avela adds `bandung` as a third area (coordinates of Coblong). Veriqu's public cafe directory gives Panduan a list of cafes in Coblong as indoor places to wait out smoke, with OpenStreetMap attribution; it replaces the protective products, which Veriqu does not sell. FlowGanic's `/rekap` for its three RW in Coblong, summed per waste type, feeds the Beranda waste section. For the other areas both answer `covered: false` and the app says the partner covers Bandung only. | Owner, 8 Dec: grouped with both; Veriqu's catalogue is a cafe menu and FlowGanic is Bandung RW data | Veriqu runs live with no key. FlowGanic needs its `X-API-Key`; both calls checked live on 8 Dec. |
| D-40 | Chart fills (the ISPU scale and partner bars) are set in OKLCH and converted to sRGB hex: anchored to the accent's lightness and chroma, oklch(0.848 0.156 82.4), with the hue moved per ISPU band. Status text colors stay as they are. | Owner, 20 Nov: the bars looked too dark | DESIGN, Chart Fills in OKLCH, lists each source value. |
| D-36 | Superseded by D-37. The app uses one dark palette on the 60/30/10 rule: gray `#2B2D31` for 60% (background and surfaces), silver `#D9DADC` for 30% (text, outlines, selection, active tab), and yellow `#FFC93C` for 10%, only as the fill of the one primary button on a screen. Status colors (danger, warning, information) stay muted and outside the rule. The app no longer follows the system light or dark setting. Supersedes the teal light and dark palette of 10 November. | Owner, 20 Nov | DESIGN tokens, the theme module, `app.json`, and the icon and splash change together; T-24 checks the single theme. |
| D-42 | Every data route of the core needs a sign-in token (the app) or a group's `X-API-Key` (peers). Only `/api/health`, `/api/v1/auth/login`, and `/api/v1/auth/demo` stay open. | FlowGanic asked on 9 Dec to close the open routes; PR #24 | Signed out, the app offers only Masuk and Darurat. `areas:read` also covers `/facilities`. D-27's open host service is reached with a key. |
| D-43 | The five demo accounts sign in with one tap (`POST /api/v1/auth/demo`, username only) while `AVELA_DEMO_LOGIN=1`. `uji-mitra` always needs its password. The route is rate limited like login. | Owner, 9 Dec, for the graded demo; PR #22 | While it is on, anyone who reaches the API can act as a demo account (all data is synthetic). Turn it off after grading. |
| D-44 | API documentation is Redoc at `/api/docs`, styled like the landing; Swagger UI moves to `/api/swagger`. The landing page is static HTML in `apps/web/docs`, hosted on Vercel at `https://avela-mu.vercel.app`, never on the STB. | Owner, 9 Dec; PRs #18 and #19 | The STB runs only microservice containers (slide 23). The landing's APK button opens the latest GitHub Release. |
| D-45 | The backend README stays Markdown, `services/core/README.md`; no `README.pdf` is kept in the repository. | Owner, 10 Dec | Slide 20 names a README.pdf; the Markdown renders on GitHub and changes with the code. `scripts/md2pdf.py` can still export it if a grader asks. The testing report is still exported to PDF (C-10). |
| D-46 | The integration service reuses a good partner answer for 10 minutes, so app traffic reaches each partner at most once per answer in that window. This is the call limit in the written partner agreement (C-16). | Owner, 10 Dec: fix every gap before the demo | Partner data on screen can be up to 10 minutes old and says when it was retrieved. Restarting the service clears the cache. |
| D-47 | The release APK is published on the GitHub Release tagged `v<version>` as `avela-v<version>.apk`, the first one `avela-v0.2.0.apk`, not as `Aplikasi_Release.apk`. | Owner, 10 Dec: a name that says the app and its version | The deck and the grading workbook call the file `Aplikasi_Release.apk`; the Edunex submission says the linked file is that APK, and the release asset can be renamed if a grader asks. The landing's APK button opens the latest release, so it needs no change per version. |
| D-35 | Until a partner's live endpoint is wired, its adapter runs against a fixture built from Avela's request, and every response from it carries `isMock: true`. The app shows "Data contoh (mock)" next to the source. Replacing the fixture with the live call changes only the adapter. | Deck slide 27 allows a mock from the contract; AGENTS forbids calling a mock live | The mock label stays until the live call is recorded. |

## Proposed

| ID | Proposal | Why | Confirm by |
| --- | --- | --- | --- |

Confirmed on 19 November: P-01 (D-28), P-02 (D-29), P-04 (D-30), P-05 (D-31), P-06 (D-32).

## Open Questions

| ID | Decision needed | Owner | Due |
| --- | --- | --- | --- |
| Q-14 | Keep or remove the example facility distance on Fasilitas and Detail Fasilitas ("jarak contoh", from the D-37 redesign). The app asks for no location (D-25), so the number is not the resident's distance, even though it is labelled as an example. | Riantama, with Mishael | Before the release APK |

Resolved: Q-01 (D-06), Q-02 (D-14), Q-04 (simulated staff accounts `petugas1` and `petugas2`), Q-06 (D-08, D-15), Q-08 (D-33), Q-09 (D-18, D-19), Q-10 (D-34), Q-11 (D-19), Q-12 (STB measured in A-04: ZTE B860H, Armbian, `aarch64`, 913 MiB RAM, the image builds), Q-13 (D-29). Dropped as out of scope: Q-05 (custom forecasting), Q-07 (attachments).

## Alternatives Considered

| Alternative | Why it was not chosen |
| --- | --- |
| Onsite-first with digital results only | Does not let a resident get a review before travelling in smoke. |
| Autonomous AI symptom diagnosis | Unvalidated clinical inference; the product is built around human review. |
| Separate staff web console | A second app, deployment, and test surface in four weeks. |
| Core calls Open-Meteo directly | The deck keeps integration off the STB. |
| Population dashboard for health workers | The primary user is the resident. The area health signal covers the area-level view. |

## Change History

| Date | Change |
| --- | --- |
| 2026-11-10 | Name, workspace, theme, and resident direction set. Documentation baseline created. |
| 2026-11-10 | API shortlist researched and design refined. |
| 2026-11-11 | Owner authorized the core build with FastAPI and SQLite. |
| 2026-11-12 | D-06 and D-08 confirmed. D-14 to D-21 added. Scope-freeze gate A-17 retired. |
| 2026-11-17 | D-22 to D-27 added from the submitted DDD paper. |
| 2026-11-19 | Owner delegated the open choices. D-28 to D-35 added; Q-08, Q-10, Q-12, Q-13 resolved. |
| 2026-11-20 | D-36: the owner chose the gray, silver, and yellow 60/30/10 palette for the redesign. |
| 2026-11-20 | D-37: light "udara terang" redesign with Bricolage Grotesque, Onest, Lucide icons, and Figma spot illustrations; supersedes D-36. |
| 2026-11-20 | D-38: ISPU category colors on the category chip and a legend on the forecast bars. |
| 2026-11-20 | D-39: no gradients, heavy borders, list cards, or blue text. |
| 2026-11-20 | D-40: OKLCH chart fills. |
| 2026-12-08 | D-41: features follow Veriqu's and FlowGanic's real APIs; Bandung added. |
| 2026-12-09 | D-42: every data route needs a token or a key. D-43: one-tap demo sign-in. D-44: Redoc docs page, Swagger at `/api/swagger`, landing on Vercel. |
| 2026-12-10 | D-45: no README.pdf. D-46: partner answers reused for 10 minutes. Q-14 opened. D-34 notes that `avela-int` is not created yet. D-47: the APK is published as `avela-v<version>.apk`. |
