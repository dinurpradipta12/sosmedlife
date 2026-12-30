# Rilis

`npm run build` menghasilkan situs statis di `dist/`. Tidak perlu server khusus atau kunci API.

- **Cloudflare Workers:** `wrangler.jsonc` sudah siap. Hubungkan repo GitHub di dasbor, build `npm run build`, deploy `npx wrangler deploy`. Setiap `git push` ke `main` merilis versi baru. Dari komputer sendiri: `npm run build && npx wrangler deploy`.
- **Cloudflare Pages, Netlify, Vercel:** perintah build `npm run build`, folder `dist`.
- **GitHub Pages:** unggah isi `dist`. Semua alamat relatif, jadi boleh di subfolder.
- **itch.io:** zip isi `dist` dengan `index.html` di akar, pilih HTML5.

Aktifkan HTTPS supaya bisa dipasang sebagai aplikasi dan dimainkan luring. Aktifkan gzip atau brotli, termasuk untuk `.glb`. Saat merilis versi baru, naikkan `V` di `public/sw.js`. Bila bentuk simpanan berubah, naikkan `VERSION` di `engine.ts` dan tambahkan migrasi di `save.ts`.
