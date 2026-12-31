# Rilis

`npm run build` menghasilkan situs statis di `dist/`. Game bisa jalan sebagai situs statis di mana saja. Login Google dan simpanan online hanya ada di Cloudflare Workers.

- **Cloudflare Workers:** `wrangler.jsonc` sudah siap. Hubungkan repo GitHub di dasbor, build `npm run build`, deploy `npx wrangler deploy`. Setiap `git push` ke `main` merilis versi baru. Dari komputer sendiri: `npm run build && npx wrangler deploy`.
- **Cloudflare Pages, Netlify, Vercel:** perintah build `npm run build`, folder `dist`.
- **GitHub Pages:** unggah isi `dist`. Semua alamat relatif, jadi boleh di subfolder.
- **itch.io:** zip isi `dist` dengan `index.html` di akar, pilih HTML5.

Aktifkan HTTPS supaya bisa dipasang sebagai aplikasi dan dimainkan luring. Aktifkan gzip atau brotli, termasuk untuk `.glb`. Saat merilis versi baru, naikkan `V` di `public/sw.js`. Bila bentuk simpanan berubah, naikkan `VERSION` di `engine.ts` dan tambahkan migrasi di `save.ts`.

## Pemberitahuan pembaruan

Setiap `npm run build` menulis `version.json` berisi id rilis dan catatan dari `news.json`. Game yang sedang terbuka memeriksa berkas itu tiap 2 menit dan saat pemain kembali ke tab. Kalau id-nya beda, muncul popup, progres disimpan, lalu game dimuat ulang sendiri setelah 15 detik. Hitungan menunggu kalau pemain sedang mengetik, berdialog, memotret, bekerja di laptop, atau mengatur kamar.

Sebelum push rilis baru, ubah isi `news.json` (paling banyak 3 kalimat pendek yang tampil).

Uji layar HP, keyboard bawaan, dan pembaruan: `npm run build && node tests/e2e/phone.mjs`.

## Login Google dan simpanan online

Kodenya ada di `worker/index.js` (server) dan `src/cloud.ts` (game). Data tiap pemain disimpan di Durable Object sendiri. Tidak ada kunci rahasia, hanya Client ID.

1. Di Google Cloud Console, buka Google Auth Platform, isi nama aplikasi dan email, pilih audiens External.
2. Buat client bertipe Web application. Isi Authorized redirect URIs dengan `https://ALAMAT-GAME/api/auth/callback`.
3. Isi Client ID ke `GOOGLE_CLIENT_ID` di `wrangler.jsonc`, lalu push. Selama kosong, tombol login tidak tampil.
4. Di halaman Audience, terbitkan aplikasi supaya semua orang bisa masuk, bukan hanya penguji.

Uji: `npm run build && node tests/e2e/cloud.mjs` (menjalankan server lokal dan Google tiruan).

## Statistik pemain

Halaman `/statistik` terpisah dari game (`statistik/index.html`, `src/statistik/`). Datanya anonim: game mengirim lewat `src/stat.ts`, server menyimpannya di Durable Object `Stats` (`worker/index.js`).

Halaman dibuka dengan kode akses. Yang tersimpan di `wrangler.jsonc` hanya sidiknya (`STATS_HASH`). Untuk mengganti kode: buat kode acak dari huruf besar dan angka, minimal 16 karakter, lalu isi hasil perintah ini.

`node -e "console.log(require('crypto').createHash('sha256').update('KODEBARU').digest('base64url'))"`

Uji: `npm run build && node tests/e2e/stat.mjs`.

## Ruang bersama online

Kodenya di `worker/lounge.js` (server, Durable Object `Lounge` lewat WebSocket), `worker/filter.js` (saringan chat), `src/net.ts`, `src/render/crowd.ts`, dan `src/ui/Bersama.tsx`. Satu ruang 12 orang, lalu ruang berikutnya terbuka. Tidak butuh login. Game tetap jalan tanpa server: ruangnya hanya berisi NPC.

Laporan chat tampil di halaman `/statistik` beserta tombol blokir. Tiga pelapor berbeda dalam sehari menutup akses otomatis selama sehari. Daftar kata ada di `BAD` pada `worker/filter.js`.

Uji: `npm run build && node tests/e2e/ruang.mjs`. Foto kamar untuk Cari Kos: `node tools/foto/kos.mjs`.
