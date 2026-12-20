# Avela

Avela adalah aplikasi seluler bagi warga di wilayah terdampak asap kebakaran hutan dan lahan untuk membaca prakiraan PM2.5 di wilayahnya, melaporkan keluhan dari rumah, dan menerima tanggapan dari petugas fasilitas kesehatan.

Avela dikembangkan sebagai tugas besar II3160 Teknologi Sistem Terintegrasi dan II3140 Pengembangan Aplikasi Web dan Mobile, Institut Teknologi Bandung, 2026, oleh Mishael Gilland (18224005) dan Riantama Putra (18224061).

## Masalah yang Diselesaikan

Saat asap datang, warga biasanya hanya menerima angka kualitas udara tanpa tahu langkah berikutnya. Ketika batuk atau sesak mulai terasa, mereka harus memutuskan sendiri apakah perlu menembus asap menuju fasilitas kesehatan. Perjalanan yang tidak perlu menambah paparan, sedangkan menunda pemeriksaan bisa memperburuk keadaan.

Avela memberi jalan tengah. Warga mengirim laporan lebih dulu dari rumah, petugas meninjau laporan itu bersama kondisi asap di sekitar waktu gejala muncul, dan warga melihat dengan jelas apakah laporannya sudah ditinjau atau belum.

## Fitur Utama

- Memilih Pekanbaru, Palangka Raya, atau Bandung tanpa izin lokasi, lalu melihat prakiraan PM2.5 per jam beserta sumber, umur data, kategori acuan ISPU, dan jumlah laporan dari wilayah itu dalam tujuh hari terakhir.
- Membaca panduan perlindungan dari publikasi Kementerian Kesehatan dan membuka layar Darurat berisi nomor 119 dan 112 yang tetap bisa dipakai tanpa masuk akun maupun tanpa internet.
- Mengirim laporan keluhan yang tidak akan tercatat ganda walaupun dikirim ulang. Setiap laporan menyimpan rata-rata dan puncak PM2.5 wilayah sejak gejala muncul sampai laporan dikirim.
- Memantau status dan riwayat laporan, menjawab pertanyaan petugas, dan melihat penanda setiap kali ada pembaruan.
- Petugas memakai aplikasi yang sama untuk mengklaim laporan, meminta informasi tambahan, memberi tanggapan, menutup laporan, dan menerbitkan hasil pemeriksaan. Koreksi hasil disimpan sebagai versi baru tanpa menghapus versi lama.
- Melihat direktori fasilitas simulasi beserta layanan dan jadwal bukanya.
- Di Bandung, melihat kafe dan resep minuman dari Veriqu serta rekap sampah terkelola dan tempat setor sampah dari FlowGanic.
- Kelompok lain dapat memakai API publik Avela untuk peringatan asap, sinyal kesehatan wilayah yang menyembunyikan jumlah laporan 1 sampai 4, dan panduan perlindungan, masing-masing dengan kunci API yang aksesnya dibatasi.

Veriqu dan FlowGanic adalah kelompok mitra yang ditetapkan dalam [makalah DDD](docs/Makalah_DDD.pdf). Kesepakatan tertulis dengan kedua kelompok, mulai dari *endpoint*, format data, batas panggilan, sampai kontak, tercatat di [README layanan inti](services/core/README.md#partner-agreements). Bila data mitra tidak dapat diambil, aplikasi menampilkan keterangan bahwa data sedang tidak tersedia atau memberi label "Data contoh (mock)" pada data contoh.

Semua akun, petugas, fasilitas, dan kasus di Avela bersifat fiktif. Avela tidak mendiagnosis penyakit dan bukan layanan klinis.

## Tangkapan Layar dan Demo

![Layar Masuk, Beranda, Detail Laporan, dan Antrean petugas di aplikasi Avela](screenshots/avela-layar-utama.jpg)

Dari kiri ke kanan tampak layar Masuk, Beranda, Detail Laporan, dan Antrean petugas. Tangkapan layar diambil dari Expo Web dengan data fiktif.

- [Halaman *landing* Avela](https://avela-mu.vercel.app)
- [APK Android v0.2.1](https://github.com/veinsan/avela/releases/tag/v0.2.1)
- [Video demonstrasi](https://youtu.be/-wWSj9nfJY4)
- [Dokumentasi API](https://avela.stei.fun/api/docs) dan [Swagger UI](https://avela.stei.fun/api/swagger)
- [Laporan akhir](docs/Laporan_Akhir_K01_Avela.pdf)

## Tech Stack and Rationale

- **FastAPI and SQLite** run the core service. Both are light enough for the class set-top box, where the core is limited to 256 MB of memory and half a CPU, and FastAPI validates every request and generates the OpenAPI documentation.
- **Docker Compose, Nginx, and Cloudflare Tunnel** run the core on the set-top box behind a public HTTPS address with rate limits and security headers, without opening any port to the internet.
- **A separate integration service** written in FastAPI runs outside the set-top box. It pushes the Open-Meteo PM2.5 forecast to the core every hour and wraps the Veriqu and FlowGanic APIs in anticorruption layers, so the set-top box runs only the core and no partner key ships inside the app.
- **React Native with Expo SDK 58** builds the Android app from one JavaScript codebase, as the course requires. React Navigation separates the resident and staff tabs, and expo-secure-store keeps the session token on the device.
- **pytest and Jest** cover the core service, the integration service, and the app, and every dependency version is pinned.

## Repository Layout

| Path | Contents |
| --- | --- |
| `services/core` | Core microservice with FastAPI and SQLite, deployed on the set-top box ([README](services/core/README.md)) |
| `services/integration` | Integration service with the Open-Meteo push job and the Veriqu and FlowGanic adapters ([README.txt](services/integration/README.txt)) |
| `apps/mobile` | React Native app for residents and staff ([README](apps/mobile/README.md)) |
| `apps/web/docs` | Static landing page hosted on Vercel ([README](apps/web/docs/README.md)) |
| `infra/stb` | Docker Compose, Nginx gateway, Cloudflare Tunnel, and the daily database backup |
| `docs` | DDD paper and final report in PDF |
| `screenshots` | App screenshots used in this README |

## Installation and Setup

You need Python 3.12 or newer, [uv](https://docs.astral.sh/uv/), Node.js 20 or newer, and Git Bash on Windows. Run every command from the repository root unless a step says otherwise.

1. Start the core service.

   ```bash
   cd services/core
   uv venv .venv && uv pip install --python .venv/Scripts/python.exe -r requirements-dev.txt
   export AVELA_JWT_SECRET=replace-with-a-random-string-of-at-least-32-characters
   export AVELA_DEMO_PASSWORD=choose-a-demo-password
   .venv/Scripts/python.exe -m app.seed
   .venv/Scripts/python.exe -m uvicorn app.main:app --reload --host 0.0.0.0
   ```

   The API documentation opens at [localhost port 8000](http://127.0.0.1:8000/api/docs).

2. Start the integration service if you want partner data locally, following [services/integration/README.txt](services/integration/README.txt). Without a partner URL or key, each adapter reads a labelled fixture.

3. Start the app and point it at the core on your laptop.

   ```bash
   cd apps/mobile
   npm install
   EXPO_PUBLIC_API_URL=http://<laptop-ip>:8000 npx expo start
   ```

4. Run the tests. The core has 31 pytest tests, the integration service has 24, and the app has 48 Jest tests plus 3 opt-in API integration tests.

   ```bash
   (cd services/core && .venv/Scripts/python.exe -m pytest -q)
   (cd services/integration && .venv/Scripts/python.exe -m pytest -q)
   (cd apps/mobile && npm test)
   ```

The demo accounts are `warga1`, `warga2`, `petugas1`, `petugas2`, and `petugas3`, all using the password from `AVELA_DEMO_PASSWORD`. Other groups get a scoped API key and the `uji-mitra` test account as described in [Getting Access](services/core/README.md#getting-access).

### Environment Variables

Each service reads its own `.env` file, which is never committed. The templates are [infra/stb/.env.example](infra/stb/.env.example) and [services/integration/.env.example](services/integration/.env.example).

| Variable | Used by | Purpose |
| --- | --- | --- |
| `AVELA_JWT_SECRET` | Core | Signs session tokens and needs at least 32 random characters |
| `AVELA_DEMO_PASSWORD` | Core seed | Password of the five demo accounts |
| `AVELA_PEER_TEST_PASSWORD` | Core seed | Separate password of `uji-mitra`, the account shared with other groups |
| `AVELA_DB_PATH` | Core | SQLite file, `/data/avela.db` in Docker and `avela.db` locally |
| `AVELA_DEMO_LOGIN` | Core | Set to `1` to enable one-tap sign-in for the five demo accounts |
| `AVELA_CORS_ORIGINS` | Core and integration service | Comma-separated origins allowed for the Expo web build, unset by default |
| `TUNNEL_TOKEN` | Set-top box tunnel | Cloudflare Tunnel token for `avela.stei.fun` |
| `AVELA_CORE_URL`, `AVELA_SNAPSHOT_KEY`, `PUSH_INTERVAL_MINUTES` | Integration service | Target and interval of the PM2.5 snapshot push |
| `VERIQU_*`, `FLOWGANIC_*` | Integration service | Partner URLs, keys, and area mapping, where an empty URL means the labelled fixture |
| `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_INTEGRATION_URL` | App | Service URLs that hold no secret and default to the HTTPS hosts |

### Deployment

The core deploys to the set-top box with Docker Compose from `infra/stb`, and the steps for deployment, backup, and restore are in [Deploy on the STB](services/core/README.md#deploy-on-the-stb). The integration service runs outside the set-top box as described in its [README.txt](services/integration/README.txt). The Android APK is built with EAS as described in [Release APK](apps/mobile/README.md#release-apk).
