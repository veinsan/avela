# Avela landing (statis, tanpa build)

HTML + CSS + JS biasa. Font dari Google Fonts, ikon Lucide inline, ilustrasi SVG hasil Figma AI (tanpa background),
ikon 3D dari `apps/mobile/assets/icons3d`.

## Jalankan lokal
    cd apps/web/docs
    python3 -m http.server 8787     # lalu buka http://127.0.0.1:8787

## Deploy ke Vercel
1. Taruh folder ini di repo sebagai `apps/web/docs`.
2. Vercel > Add New Project > pilih repo > Root Directory: `apps/web/docs`. Framework Preset: Other, tanpa build command, output directory kosong.
3. Atau lewat CLI: `cd apps/web/docs && npx vercel --prod`.

## Yang perlu diisi
- `main.js`: konstanta `APK_URL` (sekarang mengarah ke GitHub Releases terbaru).
- Tambahkan `assets/og.png` dan tag `og:image` bila ingin pratinjau tautan.
