# Sosmed Life!

*Social Media Career Simulator*

Simulasi hidup dan karier media sosial di Gang Kenanga. Berjalan di browser, bernuansa hangat, dan ringan.
Versi ini adalah **vertical slice**: Bab 1 dan proyek UMKM pertama di Bab 2.

```bash
npm install
npm run dev        # http://localhost:5173, editor konten di /#editor
npm test           # tes aturan, konten, navigasi, simpanan, dan aset
npm run build      # hasil statis di dist/
npm run test:e2e   # memainkan seluruh cerita di Chromium (butuh Playwright)
```

| Folder | Isi |
|---|---|
| `src/content` | Semua cerita, tugas, barang, NPC, dan angka ekonomi (JSON) |
| `src/core` | Aturan game. TypeScript murni, tanpa React atau three.js |
| `src/render` | Dunia 3D, karakter, kamera |
| `src/ui` | Antarmuka dan mini-game |
| `src/dev` | Editor konten, hanya ada di mode pengembangan |
| `assets-src` | Sumber Blender (skrip Python dan berkas .blend) |
| `tools/sheets` | Pembuat lembar referensi karakter: `node tools/sheets/shoot.mjs` |
| `tools/city` | Pustaka aset kota dan peta kota: `node tools/city/assets.mjs`, `node tools/city/shoot.mjs 2` |
| `docs` | Desain, arsitektur, spesifikasi, status, pengujian |

Membuat ulang aset 3D: `pip install bpy scikit-image scipy pillow`, lalu `npm run assets:blender && npm run assets:optimize`.
