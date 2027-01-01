# Cara menulis naskah cerita

`utama.txt` cerita utama, `warga.txt` cerita pribadi warga, `tenang.txt` momen tenang, `sehat.txt` saat sakit, `keluarga.txt` rumah dan keluarga (`{p}` dan `{P}` disusun untuk Kirana dan Satria). Setelah mengubah, jalankan `npm run cerita`, lalu `npm test`.

    === id | Judul | bab=3 | di=room,cafe | jam=20-24 | jika=flag,!flag,rel:raka:30 | jeda=6 | saat=kursi | kartu=Bab 3 | nada=telepon
    [raka happy] Kalimat Raka. <<raka+3 mood+5>>
    [raka sad ?raka_ditolak] Kalimat pengganti kalau dulu Raka ditolak. Ditulis TEPAT DI ATAS kalimat biasanya.
    ? Pilihan pemain -> label <<@tanda_baru ingat:Raka>>
    :label
    -> label lain
    .            (selesai)

- `jika` semua harus terpenuhi. `s_<id>` berarti adegan itu sudah lewat. `jeda` jam sejak adegan cerita terakhir.
- `saat`: `kursi`, `hujan`, `makan` untuk momen tenang; `lanjutan` untuk adegan setelah mini game.
- Efek: `mood social energi hunger xp rep` dan nama warga pakai + atau -, `waktu+menit`, `sehat+angka`, `kena:lelah` (jatuh sakit), `uang:jumlah:Label`, `skill:id:angka`, `@tanda`, `ingat:Nama`, `game:tantangan:kalau_berhasil:kalau_gagal`, `perlu:tanda` (pilihan hanya muncul kalau tandanya ada).
- Perasaan: neutral happy sad surprised angry sleepy closed wink think. `cheer` = senang sambil melompat.
