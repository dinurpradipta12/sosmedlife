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

## Keamanan level dan simpanan

- `src/core/segel.ts`: uang, XP, level, dan bab hanya bisa berubah lewat aturan game (`rule`). Nilai yang diubah dari luar dikembalikan. Simpanan di perangkat diberi cap, yang diedit tidak bisa dibuka
- `worker/periksa.js`: server menolak simpanan yang mustahil (422). Batasnya sengaja longgar. Kalau kurva XP di `levels.json` atau hadiah diubah besar-besaran, cek lagi batas ini
- `public/_headers`: header keamanan, termasuk Content-Security-Policy. Tambahkan alamatnya di sini kalau nanti memakai layanan luar
- Pegangan uji `window.__jp` hanya ada di localhost
- Batasnya: game berjalan di perangkat pemain, jadi orang yang membongkar programnya tetap bisa curang untuk dirinya sendiri. Kalau nanti ada papan peringkat atau hadiah nyata, hitungannya harus pindah ke server

Uji: `node tests/e2e/aman.mjs` dan `node tests/e2e/cloud.mjs`.

## Dashboard sponsor

Halaman `/sponsor` hanya terbuka untuk akun Google pemilik. Sidik alamatnya ada di `OWNER_HASH` pada `wrangler.jsonc`. Untuk menggantinya:

`node -e "console.log(require('crypto').createHash('sha256').update('pemilik:'+process.argv[1].toLowerCase()).digest('base64url'))" alamat@gmail.com`

- Daftar tempat, misi, bayaran misi, dan akun untuk poster kosong: `src/content/sponsor.json`. Letak poster di dunia game: bagian `iklan` di `src/content/environments.json`
- Server: `worker/sponsor.js` (Durable Object `Sponsor`). Hanya PNG, JPG, dan WebP asli yang diterima, link hanya `https://`
- Di game: `src/sponsor.ts`, `src/iklan/`, `src/render/iklan.ts`, `src/ui/Iklan.tsx`. Nama kafe diganti lewat `src/core/nama.ts`
- Angka tayang berasal dari perangkat pemain, jadi cocok untuk laporan, bukan untuk tagihan per klik

Uji: `node tests/e2e/sponsor.mjs` (butuh `baliho.png`, `poster.png`, dan `logo.png` di folder `GAMBAR`).

## Whensapp

- Server: `worker/whens.js` (Durable Object `Whens`, migrasi v5). Kode teman dihitung dari kunci perangkat, jadi tidak membuka identitas. Hanya teman yang bisa saling chat. Kunci ikut akun Google lewat `/api/kunci`
- Bertemu di gang, kafe, taman, alun-alun, mal, dan pet shop memakai `worker/lounge.js`, 8 orang per ruang. Ukuran tempat di `worker/tempat.js` harus sama dengan `environments.json` (dijaga tes)
- Klien: `src/whens.ts`, `src/net.ts`, layar di `src/ui/Whensapp.tsx`. Bonus bertemu di `src/core/bareng.ts`
- Chat tokoh cerita: isi di `src/content/obrolan.json`, aturan di `src/core/obrol.ts`. Jalan tanpa internet
- Kerja sampingan: `src/core/sampingan.ts`, `src/kurir.ts`, `src/ui/Sampingan.tsx`

Uji: `node tests/e2e/whens.mjs`
