# Spesifikasi teknis dan aset

| Bagian | Pilihan |
|---|---|
| Antarmuka | React 19, TypeScript, Vite 8 |
| 3D | three.js, React Three Fiber |
| Status | Zustand |
| Simpanan | IndexedDB lewat `idb` |
| Validasi | zod |
| Suara | Web Audio, semuanya disintesis |
| Aset | Blender 5.3 (modul Python), GLB terkuantisasi |

## Anggaran dan hasil

| Ukuran | Nilai di versi ini |
|---|---|
| Unduhan total terkompresi | sekitar 2,1 MB |
| Draw call | 12 di kamar, 16 di gang |
| Segitiga satu karakter berpakaian | sekitar 10.000 |
| Pengaruh tulang per titik | maksimal 4, ternormalisasi |

Cara menjaga tetap ringan:

- Semua perabot satu lokasi digabung menjadi satu mesh dengan satu material berwarna titik, tanpa tekstur.
- Pakaian, rambut, dan kulit digabung ulang saat baju diganti. Satu karakter 2 sampai 3 draw call.
- Wajah adalah kanvas 320 x 293 yang hanya digambar ulang saat ekspresi berubah.
- Resolusi turun otomatis di bawah 27 FPS. Mode Hemat mematikan bayangan.
- Render 3D berhenti total saat laptop, jeda, atau mini-game terbuka.

Belum dipakai: Draco, Meshopt, KTX2, dan LOD bertingkat. Asetnya sudah kecil, dan kuantisasi tidak butuh dekoder tambahan.

## Karakter

Dipahat dengan signed distance field di Python, lalu dipoligonkan, disederhanakan, dan diberi bobot tulang di Blender. Dua dasar tubuh memakai hierarki 30 tulang yang sama.

`root > pelvis > spine > chest > neck > head`, dan di tiap sisi: `clavicle > upperarm > forearm > hand > (fingers1, fingers2, thumb1, thumb2)`, `thigh > calf > foot > toe`.

- Bagian kulit yang tertutup baju disembunyikan supaya tidak tembus.
- 19 klip animasi diselesaikan dengan IK dua tulang di `anim.py`, lalu disimpan sebagai rotasi tulang biasa. Tidak ada control rig interaktif di berkas .blend.
- Tinggi kontak bersama: dudukan 0,30 m dan meja 0,56 m, dipakai oleh animasi maupun perabot.
- Saat mengetik, IK runtime menjaga tangan tetap di atas keyboard.

## Alur aset

`assets-src/blender/*.py` ke `assets-src/blend` dan `assets-src/glb`, lalu `scripts/optimize-assets.mjs` memangkas, mengkuantisasi, memvalidasi dengan glTF Validator, menulis `public/models`, `docs/asset-manifest.json`, dan ukuran perabot untuk navigasi.

Semua model dan gambar dibuat khusus untuk proyek ini. Motif kawung digambar ulang dari motif batik tradisional. Fon Fredoka dan Nunito berlisensi SIL OFL.
