---
name: integrate-peer-api
description: Use when adding, replacing, or reviewing the integration of another student group's API in Avela.
---

# Integrate a Peer API

The course requires two different groups' services in real features and proof of the calls. Run this procedure once per group. Public APIs such as Open-Meteo do not count.

## Inputs

- The group's row in the class API Registry: name, class, base URL, documentation, auth type, status.
- Their documentation and DDD paper. The video must respond to their design, so note one strength and one question while reading.
- The group's row in "Peer Integrations" in [API_CONTRACT](../../API_CONTRACT.md): Veriqu or FlowGanic, as fixed by the DDD paper (D-23).

## Procedure

1. **Check that it is usable.** Call their health or simplest endpoint. If it is not live, ask for their OpenAPI file or Postman collection and continue with a mock built from it.
2. **Send the request.** Use the message below. Ask for a key and a test account.
3. **Write the adapter** in `services/integration`. One module per group. It maps their fields to Avela's names, stops waiting after 10 seconds, caches the last good answer, and returns the envelope `source`, `retrievedAt`, `freshness`. Their key goes in the integration service's `.env`.
4. **Save a fixture.** Store one real response, with any personal data removed, next to the adapter's tests.
5. **Test the failures.** With stubbed responses: timeout, 429, malformed body, empty list. Each must give an unavailable or stale envelope, never an exception.
6. **Wire the feature.** Add the call to `ApiService.js` and show the data in its screen with the group's name as the source.
7. **Collect proof.** Capture a request log line and a screenshot of the feature. Add both to the README and plan the shot for the video.
8. **Update the documents.** Add the endpoints to the group's row in API_CONTRACT and the Partner APIs table in `services/core/README.md`, and update the A-10 row in TODO.

## Request Message

```text
Halo, kami kelompok Avela (K01, tema Health & Wellbeing).
Kami ingin memakai API kalian untuk fitur <nama fitur> di aplikasi kami.
Endpoint yang kami butuhkan: <daftar endpoint>.
Boleh minta API key, satu akun uji, dan batas pemanggilan yang kalian izinkan?
API kami: https://avela.stei.fun/api/docs. Kami siap memberi key bila kalian mau memakainya.
Kontak: <nama dan cara menghubungi>.
```

## Rules

- Two endpoints from one group are still one group.
- A mock is allowed only when the peer is late after the Registry deadline of 23 November. Label it as a mock in the app, the README, and the video, and report the delay to the assistant.
- Never put a peer's key in the app or in Git.
- Send no report, account, or result data to a peer.
- Report a peer's bug as a GitHub issue on their repository.

## Output

Report the group and slot, the endpoints wired, the tests run with their results, the proof captured, and anything still waiting on the peer.
