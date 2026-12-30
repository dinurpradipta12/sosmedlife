# Pengujian

| Perintah | Yang diperiksa |
|---|---|
| `npm test` | 49 tes: konten, penilaian, alur tugas, ekonomi, progres, kejadian, simpanan, navigasi, rig, aset, dan satu cerita penuh |
| `npm run test:e2e` | Memainkan slice lewat klik, seret, dan ketikan di Chromium, termasuk muat ulang halaman |

Tes e2e menyimpan tangkapan layar di `tests/e2e/shots`. `RESUME=berkas.json` melanjutkan dari status tersimpan.

## Hasil pada versi ini

| Kriteria brief | Hasil |
|---|---|
| Permainan baru dan Lanjutkan | Lolos |
| Pembuat karakter tersimpan dan berputar 360 derajat | Lolos |
| Ganti baju tidak merusak rig dan animasi | Lolos di tes aset dan pemeriksaan visual |
| Jalan, duduk, berdiri, mengetik | Lolos |
| NPC dan pemain tidak menembus perabot | Lolos, diuji di semua titik dan semua perabot terpasang |
| Satu rangkaian misi tuntas | Lolos, Bab 1 dan proyek kafe |
| Skor sah, revisi, dan persetujuan | Lolos |
| Bayaran dan hadiah tepat sekali | Lolos |
| Belanja dan simpanan bertahan setelah muat ulang | Lolos |
| Mouse dan sentuh | Lolos di Chromium desktop dan emulasi ponsel 390 x 844 |
| Teks tidak meluap di ponsel | Lolos di 13 layar |
| Tidak ada galat runtime | Lolos |

## Belum bisa diukur di sini

FPS nyata. Lingkungan uji tidak punya GPU, jadi target 30 FPS di ponsel dan 60 FPS di desktop **belum dibuktikan di perangkat asli**. Safari dan iPhone juga belum dicoba.
