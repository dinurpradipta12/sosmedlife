# Arsitektur

```
content/*.json --(zod)--> core/content --> core/engine <--> store (Zustand) <--> ui (React)
                                              |                  |
                                       core/nav, scoring    render/stage (three.js, R3F)
                                                                 |
                                                        db (IndexedDB, cadangan memori)
```

- **`core` tidak mengenal layar.** `engine.ts` berisi fungsi atas satu objek `GameState` yang bisa disimpan sebagai JSON. Karena itu cerita penuh bisa diuji tanpa browser.
- **Deterministik.** `rng.ts` menyimpan status acak di dalam simpanan. Selera klien dan negosiasi memakai hash dari benih dan id tugas, sehingga memuat ulang tidak mengubah hasil.
- **Tugas hanya bergerak lewat `move()`.** Tabel `FLOW` adalah satu-satunya daftar perpindahan sah: Baru masuk, Dikerjakan, Cek mandiri, Diperiksa klien, Revisi atau Disetujui, Terkirim, Menunggu hasil, Selesai.
- **Uang hanya bergerak lewat `ledger()`.** Setiap transaksi punya kunci unik, jadi bayaran dan hadiah tidak bisa ganda.
- **Lompatan waktu dipecah per 15 menit** supaya tidur tidak melewatkan balasan klien atau tagihan.
- **`render/stage.ts` membaca aturan, tidak membuatnya.** Aksi pemain berupa antrean langkah: jalan, putar badan, duduk, geser kursi.

## NPC

Jadwal menentukan tempat dan kegiatan. Saat jam berganti, NPC berdiri, berjalan ke pintu, lalu muncul di tempat berikutnya. Dialog dipilih menurut kondisi dan prioritas. Obrolan ringan tidak diulang sampai semua yang relevan habis.

## Simpanan

Tiga slot di IndexedDB, simpan otomatis setiap ada kemajuan berarti. `save.ts` menaikkan versi simpanan satu per satu dan memperbaiki rujukan ke konten yang sudah dihapus.
