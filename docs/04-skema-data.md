# Skema data

Skema lengkap ada di `src/core/schema.ts`. Semua berkas diperiksa saat game dimuat, di tes, dan di editor.

| Berkas | Isi |
|---|---|
| `chapters.json` | 10 bab, batas level, syarat lulus |
| `levels.json` | Kurva sampai level 100, gelar, cabang karier |
| `skills.json` | 6 keahlian dan 10 perk |
| `quests.json` | Misi, langkah, syarat, hadiah |
| `npcs.json` | Kepribadian, atribut, penampilan, jadwal 24 jam |
| `dialogues.json`, `smalltalk.json` | Dialog bercabang dan obrolan ringan |
| `tasks.json` | Templat tugas: brief, hasil akhir, keahlian, tenggat, dependensi, tahap persetujuan, ambang klien, hadiah |
| `challenges.json` | Mini-game dan rubriknya |
| `projects.json` | Proyek berisi beberapa tugas dan perubahan lingkup |
| `events.json` | Kejadian acak harian |
| `items.json`, `economy.json` | Barang, harga, kebutuhan, sewa |
| `environments.json` | Lokasi, perabot, titik interaksi, kamera |
| `ruang.json` | Kelas Ruang Sosmed, materi baca, saran mentor, pertanyaan harian |
| `social.json` | Akun, unggahan, loker, dan komentar di tiga aplikasi HP |
| `kos.json` | Tiga kos, tipe kamar, dan harga |
| `briefs.json` | Misi foto dan video, tantangan harian, nama benda yang dikenali kamera |
| `edits.json` | Pesanan edit foto dan video beserta syaratnya |
| `decor.json` | Warna dinding dan lantai |
| `areas.json` | Kawasan di peta dan syarat terbukanya |

## Bahasa kondisi dan efek

Dipakai bersama oleh misi, dialog, dan kejadian.

```json
{ "type": "all", "of": [ { "type": "flag", "flag": "kopi_deal" }, { "type": "weekday", "in": [5] } ] }
```

Kondisi: `always`, `flag`, `notFlag`, `met`, `notMet`, `questDone`, `task`, `stat`, `skill`, `portfolio`, `needBelow`, `time`, `weekday`, `rel`, `income`, `all`, `any`.
Efek: `flag`, `xp`, `reputation`, `need`, `rel`, `skill`, `message`, `task`, `chapter`, `deal`, `weather`, `money`.

## Menambah satu pekerjaan lepas

1. Tambahkan mini-game di `challenges.json`, misalnya jenis `choice`.
2. Tambahkan tugas di `tasks.json` dengan `"gig": true` dan `challenge` yang menunjuk ke sana.
3. Buka `/#editor` saat `npm run dev`, tekan Periksa, lalu Simpan ke berkas.

Pemeriksaan menolak tenggat yang kurang dari tiga kali waktu kerja, dependensi melingkar, dialog buntu, jadwal NPC yang bolong, dan rujukan yang tidak ada.
