# Rilis

`npm run build` menghasilkan situs statis di `dist/`. Tidak perlu server khusus atau kunci API.

- **Cloudflare Workers:** `wrangler.jsonc` sudah siap. Hubungkan repo GitHub di dasbor, build `npm run build`, deploy `npx wrangler deploy`. Setiap `git push` ke `main` merilis versi baru. Dari komputer sendiri: `npm run build && npx wrangler deploy`.
- **Cloudflare Pages, Netlify, Vercel:** perintah build `npm run build`, folder `dist`.
- **GitHub Pages:** unggah isi `dist`. Semua alamat relatif, jadi boleh di subfolder.
- **itch.io:** zip isi `dist` dengan `index.html` di akar, pilih HTML5.

Aktifkan HTTPS supaya bisa dipasang sebagai aplikasi dan dimainkan luring. Aktifkan gzip atau brotli, termasuk untuk `.glb`. Saat merilis versi baru, naikkan `V` di `public/sw.js`. Bila bentuk simpanan berubah, naikkan `VERSION` di `engine.ts` dan tambahkan migrasi di `save.ts`.

## Pemberitahuan pembaruan

Setiap `npm run build` menulis `version.json` berisi id rilis dan catatan dari `news.json`. Game yang sedang terbuka memeriksa berkas itu tiap 2 menit dan saat pemain kembali ke tab. Kalau id-nya beda, muncul popup, progres disimpan, lalu game dimuat ulang sendiri setelah 15 detik. Hitungan menunggu kalau pemain sedang mengetik, berdialog, memotret, bekerja di laptop, atau mengatur kamar.

Sebelum push rilis baru, ubah isi `news.json` (paling banyak 3 kalimat pendek yang tampil).

Uji layar HP, keyboard bawaan, dan pembaruan: `npm run build && node tests/e2e/phone.mjs`.
