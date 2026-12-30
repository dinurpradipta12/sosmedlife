# Suara

Semua diatur di `src/audio.ts` (efek, suara tokoh, lagu) dan `src/ambience.ts` (suasana sekitar). Berkasnya di `public/suara`, dibuat ulang dengan:

```
python3 assets-src/suara/musik.py   # lagu
python3 assets-src/suara/efek.py    # efek dan suasana, butuh rekaman sumber di $SUARA
```

## Dibuat untuk game ini
Enam lagu (`musik.py`), lagu Marimba Gang, suara bicara dan ekspresi tokoh, kicau parkit, petir, suara koin, dan suara mimpi.

## Rekaman dari luar

| Suara | Sumber | Lisensi |
|---|---|---|
| Ketuk, buka, tutup, taruh, pilih, peringatan | Kenney Interface Sounds, github.com/Calinou/kenney-interface-sounds | CC0 |
| Langkah, pintu, lemari, laci, saklar, kertas, minum, kain, ketikan, gelas, air, ketukan, dua meong, dengkur, makan | FilmCow Royalty Free Sound Effects Library, github.com/mcdoolz/filmcow-recorded-sounds | Bebas royalti, dari filmcow.itch.io/filmcow-sfx |
| Meong panjang | FairhavenCollection, freesound 372900, lewat github.com/APercy/petz | CC0 |
| Gonggong | Spanac, freesoundslibrary.com, lewat petz | CC BY 4.0 |
| Rengek anjing | apolloaiello, freesound 276267, lewat petz | CC0 |
| Cicit hamster dan kelinci (nada diubah) | Daniel Simon, soundbible 2144, lewat petz | CC BY 3.0 |
| Ayam jago | InspectorJ, freesound 439472, lewat petz | CC BY |
| Hujan | alex36917, freesound 524605, lewat github.com/rafaelmardojai/blanket | CC BY |
| Badai | Digifish music, freesound 41739, lewat blanket | CC BY |
| Kota | gezortenplotz, freesound 44796, lewat blanket | CC BY |
| Burung | kvgarlic, freesound 156826, lewat blanket | CC0 |
| Angin | felix.blume, freesound 217506, lewat blanket | CC0 |
| Sungai | gluckose, freesound 333987, lewat blanket | CC0 |
| Kafe | stephan, soundbible 1664, lewat blanket | Domain publik |
| Jangkrik | Lisa Redfern, soundbible 2083, lewat blanket | Domain publik |

Semua rekaman dipotong, disaring, dan disamakan volumenya. Nama pembuat juga tampil di Jeda, Kredit suara.
