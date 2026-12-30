# Karakter modular

Semua orang memakai satu rangka 30 tulang dan dimuat dari GLB lewat `GLTFLoader` (`src/render/assets.ts`, `src/render/character.ts`).

| Bagian | Cara kerja |
|---|---|
| Rambut, baju, sepatu, topi, tas | Mesh terpisah bernama `slot_nama`. Yang dipakai digabung jadi satu mesh berwarna verteks, jadi satu orang hanya 2 sampai 4 draw call |
| Topi dan rambut | Rambut dipotong tepat di garis tiap topi, lalu bagian di bawah topi tidak digambar |
| Warna | `skin`, `topColor`, `hatColor`, dan seterusnya di `look`. Motif kain digambar di kanvas |
| Usia | `look.age`: child, teen, adult, middle, elder. Mengatur tinggi, ukuran kepala, dan bungkuk. `lines` menambah garis wajah |
| Titik pasang | `SOCKETS`: handR, handL, head, chest, back, hip. `attach(objek, titik)` dan `equip('clipboard')` |
| Animasi | 24 klip, dipadukan `AnimationMixer` dengan crossfade. Tatapan dan bungkuk adalah lapisan tambahan di atasnya |
| Kepribadian | `vibe` pada NPC mengatur tempo dan kebiasaan saat diam |
| Simpanan | `look` dan `wardrobe` tersimpan di IndexedDB. Simpanan versi 3 naik otomatis ke versi 4 |

Menambah potongan baru: tulis bentuknya di `assets-src/blender/cast.py`, daftarkan di `CATALOG`, jalankan `npm run assets:blender && npm run assets:optimize`. Mengganti mesh dengan karya lain cukup memakai nama objek dan rangka yang sama.
