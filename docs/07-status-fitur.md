# Status fitur Sosmed Life!

Nama game: **Sosmed Life!** (Social Media Career Simulator), dulu Just Posting.

## Selesai dan bisa dimainkan

- Splash screen dengan logo resmi, layar judul 3D yang bergerak, tiga slot simpanan, simpan otomatis, pembuat karakter
- **Pembuka cerita:** wisuda, naik kereta atau bus, memilih satu dari tiga kos, mengobrol dengan ibu kos, mendaftar dan memilih harga, lalu masuk kamar tanpa pekerjaan
- **HP di samping layar:** Lifagram, Reads, dan Nyetok. Suka, komentar, cerita, unggah, multiakun, unggahan klien, info loker dan lamaran. Isinya bertambah mengikuti waktu game
- **Ruang Sosmed:** 26 kelas (10 dasar, 16 lanjutan di lima bidang: riset dan ide, foto dan video, komunitas, klien, iklan dan karier), tiap kelas dibaca lalu dipraktikkan. Mentor 1:1, 20 pertanyaan harian, obrolan anggota, sertifikat dasar dan sertifikat Specialist. Dibuka dari laptop, HP, atau gedungnya di Alun-Alun Kota
- **Foto latihan:** 37 foto adegan dirender dari model game sendiri (`tools/foto/scenes.js`, jalankan `node tools/foto/render.mjs`), dipakai di semua latihan, bacaan kelas, pratinjau unggahan, poster, papan cerita, laporan, dan jadwal
- **Popup hadiah:** naik level, kawasan, misi, pencapaian, dan keahlian yang didapat bersamaan tampil dalam satu popup, satu ikon untuk tiap hal
- **Tampilan utama:** kartu profil di kiri atas (foto, level, gelar, XP, empat kondisi) yang membuka halaman Profilmu; jam, kecepatan waktu, dan musik di kiri bawah
- **Ikon:** satu set ikon asli bergaya imut untuk seluruh game, HP, laptop, dan peta
- **Tata kamar:** semua perabot bisa digeser, diputar, disimpan ke gudang, dijual, atau dibeli lagi. Cat dinding dan lantai. Game menolak posisi yang menutup jalan. Minimap kamar mengikuti susunannya
- **Kamera HP:** foto, video sampai 15 detik, dan selfie dari dunia game, dengan galeri, penilaian komposisi, 12 misi konten berbayar, dan tantangan harian. Hasilnya bisa diunggah ke Lifagram dan Nyetok
- **Laptop:** meja kerja dengan jendela yang bisa digeser dan diubah ukurannya, dock, folder, peramban (Ruang Sosmed, Loker Lepas, Toko Rasi), dan pesan
- **Olah Foto dan Rangkai Video:** editor yang benar-benar mengubah foto dan video pemain, dengan 8 pesanan klien
- **Kawasan:** kamar, Gang Kenanga, kafe, Taman Danau (level 2), Alun-Alun Kota (level 4), Mal Nayanika (level 7 atau penghasilan Rp1.500.000), dengan minimap dan peta kota
- **Layar:** ponsel otomatis landscape, tampilan menyesuaikan ponsel dan iPad
- Karakter pemain di kanan dan NPC di kiri kotak dialog
- Karakter modular: 18 rambut, 2 hijab, 18 atasan dan gaun, 9 bawahan, 7 sepatu, 8 topi. Rambut bergoyang dan menyesuaikan topi
- 23 NPC berjadwal, 8 jenis mini-game, negosiasi, revisi, perubahan lingkup, 4 pekerjaan lepas berulang
- Kebutuhan, kalender, sewa, toko, lemari, penataan kamar, keahlian, reputasi, portofolio

- **Masalah berkelanjutan** (`src/core/kasus.ts`): pinjaman teman, klien kecewa, tagihan macet, atasan micromanage, akun diretas, salah unggah, dijiplak, algoritma berubah, laptop sekarat, Tante minta gratisan. Sewa menunggak lima hari berujung diusir dan game over
- **Tujuh mini game adu cepat** (`src/core/adu.ts`, `src/ui/Adu.tsx`), juga di aplikasi Arkade
- **Agensi** (`src/core/agensi.ts`, `src/ui/Agensi.tsx`): terbuka di Bab 3, modal Rp500.000, di laptop dan HP. Brand yang masuk bertambah mengikuti jumlah tim dan keahliannya. Tugas dibagi otomatis (bisa dimatikan), tim bekerja Senin sampai Sabtu jam 9 sampai 17, dan yang selesai langsung lanjut. Pemain punya "Mejamu": cek hasil, jawab pertanyaan tim, dan temui brand, 2 sampai 6 urusan sehari. Yang dibiarkan sehari selesai sendiri dengan hasil kurang baik. Rapat yang bagus menghasilkan klien tetap. Ditambah rekrut, briefing, gaji, sewa kantor, pembukuan, dan empat cerita tim
- **Tanpa tamat** (`src/core/target.ts`): tiga target per minggu, Bab 3 sampai 10 terbuka lewat syarat pencapaian

- **Laptop:** terbuka ke layar utama dengan ringkasan hari ini. Email (`src/core/surel.ts`), Papan Kerja dan Rencana Konten (`src/core/rencana.ts`), layarnya di `src/ui/Kerja.tsx`
- **Game aksi:** balap sepeda 3D lawan Kevin, Sinta, dan Arga (sewa sepeda di Taman Danau), mancing di jembatan danau, dan tangkap camilan bareng hewan peliharaan. Hadiah balap sekali sehari, hasil ikan paling banyak Rp60.000 sehari. Bisa juga dilatih gratis di Arkade. Aturannya di `src/core/balap.ts`, `pancing.ts`, `tangkap.ts`, `hiburan.ts`
- **Pet Shop dan peliharaan:** toko Kak Deya di Taman Danau, terbuka mulai level 7. Enam hewan (hamster, parkit, kura-kura, kelinci, kucing, anjing), maksimal empat ekor, bisa diberi nama, dielus, diberi makan, dan diajak jalan. Modelnya dipahat sebagai satu kulit utuh di `assets-src/pets/sculpt.py` (hasilnya `public/models/pets.glb`). Hewan lapar cuma murung, tidak bisa mati. Aturannya di `src/core/pet.ts`, isinya di `src/content/pets.json`
- **Naik level lebih berat:** level 7 butuh sekitar dua kali XP dari sebelumnya, dan XP yang didapat setelah jatah harian (100 + 12 per level) hanya dihitung sepertiga
- **Pindah kos:** lima hunian (Melati, Kenanga, Anggrek, Cempaka mulai level 8, Dahlia mulai level 15) dengan ukuran, lantai, dinding, dan sudut berbeda. Pindah lewat aplikasi Cari Kos: sewa pertama, deposit yang kembali, dan ongkos angkut. Perabot ikut pindah, yang tidak muat menunggu di gudang
- **Task yang perlu dikerjakan:** daftar tiga task paling mendesak di bawah kartu profil, dengan progres, hadiah, dan tenggat. Diketuk, karakter menuju tempatnya. Bisa dilipat
- **Ruang bersama online:** lewat pintu kamar. Pemain lain terlihat, chat muncul di atas kepala, ada emote, bisukan, laporkan, dan saringan kata, link, serta nomor HP. Maksimal 12 orang per ruang, tanpa login. Hanya jalan di alamat Cloudflare. Tiga penghuninya bertanda NPC. Diuji dengan server lokal, belum dengan pemain sungguhan
- **Login Google:** Client ID sudah dipasang. Perlu redirect URI terdaftar di Google Cloud Console. Client Secret tidak dipakai
- **Sponsor:** dashboard terpisah di `/sponsor`, khusus akun Google pemilik. Tujuh poster dan baliho, logo dan nama kafe, unggahan sponsor di Lifagram dan Reads, serta misi dari brand. Ada jadwal, tombol matikan semua, riwayat, dan laporan. Tempat kosong menampilkan ajakan pasang iklan ke @dinurpradiptaa
- **Whensapp:** chat dengan Ibu, adek (Dika), ibu kos, Dinur, Raka, Reno yang suka pinjam uang, dan nomor penipu. Adek yang tidak dikasih uang jajan mengadu ke Ibu dengan cerita yang dilebih-lebihkan. Ditambah teman online: pindai pemain di sekitar, kode teman, chat, dan ajakan WFC, kolaborasi konten, atau jalan bareng dengan bonus sekali sehari. Hanya teman yang bisa chat, ada blokir, lapor, dan sembunyi dari pencarian. Bagian online hanya jalan di alamat Cloudflare
- **Pemain lain di kota:** setelah Whensapp online dinyalakan, pemain lain terlihat di gang, kafe, taman, alun-alun, mal, dan pet shop, maksimal 8 orang per ruang
- **Gang Kenanga baru:** jalan melingkar mengitari taman kecil dengan air mancur, kios kopi, rak buku warga, jalur jogging, dan tempat piknik. Ada jalan kaki ke Taman Danau dan Alun-Alun Kota
- **Kerja sampingan:** jaga toko Raka, bantu barista (level 3), dan antar paket keliling gang. Dibayar hari itu juga, dua kali sehari
- **Mal Nayanika dua lantai:** eskalator naik dan turun yang berjalan, lift kaca, dan pengunjung yang lalu-lalang. Lantai 1: toko buku, baju, perabot, gadget, mesin capit dengan enam boneka koleksi, kolam koin, panggung, es krim, dan papan petunjuk. Lantai 2: bioskop dengan tiga film, mesin arkade, pujasera dengan kursi yang bisa diduduki. Susunan di `src/content/environments.json` (bagian `up` untuk lantai atas), bangunan di `src/render/mall.ts`, aturan di `src/core/mal.ts`
- **Peta kota:** pulau yang dirender dari susunan asli tiap kawasan. Setelah mengubah gang, taman, atau alun-alun, jalankan `node tools/peta/render.mjs` supaya gambar dan letak pinnya ikut berubah
- **Jarak antar karakter:** pemain, warga, pemain lain, pengunjung mal, dan peliharaan tidak saling tembus. Yang berjalan memutar, yang bertumpuk di satu titik bergeser (`src/core/jarak.ts`). Saat dialog, orang yang menghalangi kamera disembunyikan sementara
- **Acara:** tab Acara di `/sponsor`, khusus pemilik. Jenis: Tahun Baru, Imlek, Ramadan, Lebaran, Natal, atau acara lain. Bisa pilih tempat, waktu, kembang api, dan isi undangan. Undangan muncul sebagai popup dan pesan, jamnya ikut server sehingga kembang api menyala serentak. Ada pratinjau. Aturan di `worker/acara.js`, `src/acara.ts`, dekorasi di `src/content/tema.json`
- **Pantai Arunika dan Bukit Bintang:** dua kawasan luas yang terbuka dari level 1. Alam di `src/render/alam.ts`, kembang api di `src/render/kembang.ts`
- **Ramadan dan Pasar Wadai:** saat acara Ramadan aktif, pantai punya empat lapak wadai Banjar, buka jam 15 sampai 21 waktu game, 11 macam kue dengan ceritanya. Pemain boleh ikut puasa atau tidak: yang puasa menyimpan belanjaan sampai berbuka jam 18. Obrolan warga ikut berubah. Bahasa Banjarnya perlu dicek pemilik. Aturan di `src/core/wadai.ts`
- **Pantai yang diperluas:** 48 x 28 petak dengan jalur papan bercabang, tanjung dan mercusuar, dermaga, area kemah, voli, warung Acil Ida beserta meja, dan penjaga di tiap gerobak. Bisa duduk atau rebahan di tikar, kursi pantai, dan pasir, juga terlihat oleh pemain lain
- **Mode sinematik:** tombol Bikin film di tempat acara, atau Sinematik di aplikasi kamera. Tujuh gerak kamera dan mode otomatis, gaya, tulisan, layar lebar atau 9:16, rekam sampai 60 detik dengan suara, lalu simpan atau bagikan. Video tidak dikirim ke server. Kode di `src/render/sinema.ts` dan `src/ui/Sinema.tsx`
- **Perubahan dashboard lebih cepat sampai:** game mengecek tiap menit, dan tab game di browser yang sama langsung ikut berubah
- **Kafe dan WFC:** empat kafe tempat kerja (Kopi Tepi Gang, Loteng Kerja di Alun-Alun, Kopi Rimbun di Taman Danau, Kopi Ujung Ombak di Pantai), masing-masing dengan menu dan pemandangan jendela yang mengikuti jam dan cuaca. Duduk lalu pilih "WFC di sini": pandangan dari dada, laptop di depan dan bisa dipakai penuh, termasuk Whensapp, Lifagram, Reads, dan Nyetok (juga ada di laptop kamar). Bisa mendekat, melihat sekeliling, dan pesan ke meja. Jam tetap berjalan. Tugas 8% lebih cepat, 15% dengan pesanan. Bonus 2 XP dan suasana hati per 30 menit, paling banyak 4 jam sehari. Aturan di `src/core/wfc.ts` dan `src/core/kafe.ts`, meja dan tangan di `src/render/meja.ts`. Barista dan tamu di tiga kafe baru belum bisa diajak ngobrol.
- **Sponsor per kafe:** tiap kafe punya slot sendiri: papan nama di depan, logo di dalam, serta kartu meja dan gelas di pandangan WFC. Nama kafe bisa ikut brand. Ada misi foto untuk tiap kafe.
- **Tahan rilis baru:** semua potongan kode dimuat di awal, jadi rilis di tengah main tidak memutus permainan. Kalau tetap gagal, game menyimpan, memuat ulang, dan kembali ke tempat yang sama (`src/muat.ts`, uji `tests/e2e/rilis.mjs`). Suara yang ditolak iPhone dicoba lagi di ketukan berikutnya. Galat dari skrip titipan browser tidak lagi dihitung, dan tabel galat di /statistik menandai versi sekarang atau lama.
- **Grup Circle Sosmed:** satu grup diskusi untuk semua pemain di Whensapp, terbuka mulai level 5 dan butuh fitur online menyala. Saringan kata, link, dan nomor HP sama seperti chat pribadi. Pesan bisa dilaporkan, dan pengirimnya langsung tersembunyi. Disimpan paling banyak 300 pesan atau 30 hari. Warga (NPC, bertanda "Warga") hanya bicara kalau 2 jam tidak ada pemain yang menulis: paling banyak 4 kalimat topik sehari, 1 kalimat kalau ada 3 sampai 4 pemain aktif dalam 24 jam, dan diam total mulai 5 pemain. Pertanyaan yang tidak dijawab siapa pun selama 3 menit bisa ditanggapi satu warga. Ada 24 topik tulisan sendiri yang berganti tiap hari di `src/content/circle.json` (bukan berita langsung dari internet), aturannya di `worker/circle.js`, uji di `tests/e2e/circle.mjs`.
- **Laptop kos dengan sudut pandang sendiri:** sama seperti WFC, tapi tanpa bonus dan jam tetap berhenti selama laptop terbuka. Bisa mendekat, melihat kamar, dan makan di meja dengan animasi menyuap
- **Nonton:** aplikasi di laptop kos dan laptop WFC, empat film animasi pendek buatan sendiri (`src/ui/film.ts`), masing-masing sekitar 40 detik, belum ada suara filmnya. Dihitung kalau ditonton sampai habis: waktu maju 45 menit dan suasana hati naik, efek penuh untuk film pertama tiap hari. Butuh internet. Makan sambil nonton memberi tambahan. Aturan di `src/core/nonton.ts`
- **HP mode POV:** tombol di sebelah HP memindah tampilan antara di samping dan dipegang dua tangan dari sudut pandang sendiri. Pilihannya tersimpan. Geser latar untuk menoleh
- **Kursi pantai:** karakter bersandar di sandaran kursi dengan kaki lurus, langsung dalam mode POV (geser untuk melihat sekitar, otomatis mendongak saat kembang api). Tombol: Lihat badan / Mode POV, Buka HP, Bangun. HP bisa dibuka tanpa bangun dari kursi. Diuji di ukuran HP dan laptop lewat `tests/e2e/kursi.mjs`; belum diuji di HP sungguhan atau dilihat pemain lain secara online.
- **HP mode POV:** bentuknya mengikuti HP asli (ramping), tangan digambar dari model 3D buatan sendiri mengikuti warna kulit dan baju pemain (`src/render/genggam.ts`). HP mode samping di layar kecil juga dirampingkan.
- **Hemat kuota server:** penyebab jatah gratis Cloudflare habis pada 31 Desember 2026 adalah dashboard `/statistik` yang membaca seluruh data tiap menit (diukur dengan 300 pemain tiruan: 41.189 baris sekali buka, 59 juta baris sehari kalau dibiarkan terbuka, padahal jatahnya 5 juta). Sekarang dihitung sekali baca dengan jatah harian sendiri, sekitar 1 juta baris sehari paling banyak untuk satu rentang waktu. Data anonim dikirim tiap 5 menit. Ukur lagi dengan `node tests/e2e/ukur.mjs 300`
- **Tombol Pulang:** di semua tempat di luar kos, di atas tombol HP (juga di kursi pantai mode POV). Dari gang, kafe gang, dan ruang bersama langsung ke kamar (5 menit waktu game). Dari tempat lain lewat perjalanan biasa
- **Cerita utama Bab 1 sampai 10:** benang merahnya pertanyaan Ibu, "Kerjaan kamu itu sebenarnya apa?". Ada 34 adegan: rival bernama Rangga, tiga klien di hari yang sama, pemain tumbang karena lembur, tender Festival Arunika, Ibu dan Dika datang ke kota (Bab 5), sampai penutup di Bab 10. Bab 3 sampai 5 paling lengkap, Bab 6 sampai 10 masing-masing satu adegan. Kisah nyata Dinur (kerja sejak kelas dua SMA, lulusan SMA, lima tahun jadi desainer, 18 klien dengan 50 konten sehari, tipes tiap bulan, lalu menemukan sistem) diceritakan oleh tokoh Dinur
- **Pilihan yang diingat:** ada tulisan "akan mengingat ini", dan kalimat tokoh berubah di bab berikutnya. Bu Tari bisa berhenti jualan sampai pemain datang membantu
- **Cerita pribadi warga:** Raka, Kak Laras, Bu Tari, Pak Bimo, dan Dinur punya tiga cerita yang terbuka seiring kedekatan. Rangga satu
- **Momen tenang:** di kursi pantai malam hari, telepon Ibu saat hujan, dan makan bareng penghuni kos
- **Mengubah naskah:** edit `cerita/*.txt`, jalankan `npm run cerita`, lalu `npm test`. Caranya di `cerita/BACA.md`. Aturan di `src/core/cerita.ts`
- **Kesehatan:** nilai 0 sampai 100 di kartu profil, dipengaruhi makan, tidur, jam kerja, dan olahraga. Lima penyakit: maag (perut kosong, kopi tanpa makan), flu, nyeri leher dan mata, kelelahan, dan tipes. Sakit memperlambat kerja dan membatasi energi. Dibiarkan sampai gawat, pemain pingsan dan dibawa ke rumah sakit. Pemain baru belum bisa sakit sebelum bayaran pertama. Rincian harian di aplikasi Sehat. Aturan di `src/core/sehat.ts`, adegannya di `cerita/sehat.txt`
- **RS Naya Medika:** di peta kota, terbuka dari level 1. Poli umum, IGD, cek kesehatan, rawat inap, dan apotek. Surat sakit memundurkan tenggat. Kalau uang kurang, bisa dicicil tanpa bunga. Petugas: dr. Arum, Suster Wening, Mas Galih, Mbak Tika
- **Asuransi Arunika Sehat:** mulai level 5. Sehat Dasar Rp20.000 per minggu (ganti 70% lewat klaim), Sehat Plus Rp55.000 per minggu (ditanggung penuh di tempat). Ada masa tunggu 3 hari, batas per 30 hari, dan klaim butuh tiga berkas yang benar
- **Nama tempat:** sejak 1 Januari 2027 "Bahari" hanya nama kotanya. Tempat lain memakai Nayanika dan Arunika: Mal Nayanika, Pantai Arunika, Kampus Nayanika, Festival Arunika. Nama tempat baru berikutnya juga memakai dua nama itu
- **Tanpa kedipan putih:** kanvas 3D langsung digambar ulang tiap kali ukurannya berubah, warna halaman di belakangnya mengikuti langit, dan resolusi otomatis tidak lagi naik turun terus. Kalau HP mengambil alih grafis sebentar, gambarnya pulih sendiri tanpa memuat ulang. Diuji lewat `tests/e2e/kedip.mjs`, belum di HP asli
- **Gerak karakter halus:** sejak 1 Januari 2027 kaki tidak lagi terpuntir sesaat di tiap langkah, celana kiri dan kanan tidak lagi menempel, dan tangan bertumpu di atas meja saat duduk. Aturannya di `src/render/character.ts` dan `src/render/stage.ts`, dijaga `tests/gerak.test.ts`, yang juga memastikan tidak ada pohon di depan papan iklan
- **Tombol daya:** di sebelah pengaturan. Isinya simpan dan keluar, mulai ulang game (progres tetap ada), dan beri feedback
- **Feedback dan rating:** popup "Bagaimana pengalaman kamu memainkan game ini?" muncul sekali saja per pemain, setelah sekitar 12 menit bermain dan saat pemain tidak sedang sibuk. Isinya bintang 1 sampai 5, pesan, nama, dan email (tiga terakhir boleh kosong). Semua masuk ke `/feedback`: siapa pun bisa menulis di sana, tapi daftar kirimannya hanya terbuka dengan kode akses yang sama dengan `/statistik`. Ada saringan bintang dan tombol hapus. Hanya jalan di alamat Cloudflare. Server di `worker/index.js` (tabel `masukan`), uji dengan `node tests/e2e/masukan.mjs`
- **Gaya:** aplikasi di HP, lemari di kamar, dan toko baju di mal memakai layar yang sama. 40 lebih pakaian bisa dicoba dulu sebelum dibeli, semua bisa diganti warna. Ada 12 setelan siap pakai (beli dua potong atau lebih lebih murah 15%), empat tempat menyimpan gaya sendiri, tombol acak, dan salon untuk rambut. Gaya baru menaikkan suasana hati sekali sehari. Aturan di `src/core/gaya.ts`. Warna baju orang yang lalu-lalang juga berganti tiap hari
- **Arkade 2D:** tiga game baru dengan karakter pemain sendiri dalam bentuk 2D: Kejar Tayang (lari dan lompat di atap kota, level tanpa batas), Lompat Awan, dan Bersih Notifikasi. Gambar, tata level, dan musuhnya buatan sendiri. Aturan di `src/core/lompat.ts`, `awan.ts`, `bata.ts`, gambarnya di `src/ui/Dua.tsx`. Tidak memakai energi dan tidak memberi uang
- **Mancing satu tombol:** ketuk saat pelampung tenggelam, tahan untuk menggulung, lepas saat ikannya melawan. Gambarnya tidak lagi ikut tersendat oleh angka di layar. Sepeda di balap sekarang dikayuh
- **Kendaraan:** aplikasi Garasi di HP. Sepeda Rp450.000, motor bekas Rp1.900.000, motor matic Rp3.900.000, mobil mungil Rp9.500.000, mobil keluarga Rp18.500.000. Waktu di jalan 20 sampai 60% lebih singkat, dengan bensin, servis, dan risiko mogok kalau servisnya dibiarkan. Mobil butuh rumah sendiri. Kendaraannya terlihat parkir di tempat tujuan, tapi tidak bisa disetir bebas. Aturan di `src/core/kendaraan.ts`
- **Rumah sendiri:** aplikasi Properti. Griya Arunika Rp9.800.000, Kavling Arunika Rp6.400.000 ditambah bangun Rp5.200.000, dan Cluster Nayanika Rp16.800.000. Bayar tunai, KPR (DP 20%, bunga 0,6% per minggu dari sisa, denda telat), atau KPR syariah (harga disepakati di awal, tanpa bunga dan denda), 8, 16, atau 24 minggu waktu game. Cicilan paling banyak 40% penghasilan. Telat bisa minta keringanan dua kali, cicilan keempat yang menunggak berarti lelang, tanpa game over. Aturan di `src/core/rumah.ts`
- **Renovasi petak:** denah rumah berupa petak, paling besar 5 x 3. Bisa beli lahan, mengisi petak dengan kamar mandi, dapur, ruang keluarga, ruang kerja, ruang baca, kamar tamu, kamar anak, taman, carport, atau memperluas ruang utama. Gaya dinding dan lantai bisa diganti. Game menolak susunan yang menutup jalan
- **Keluarga:** sepenuhnya pilihan. Dua tokoh baru, Kirana (ilustrator buku anak) dan Satria (guru SD), muncul mulai level 6. Ceritanya dari kenalan, pacaran, lamaran, pernikahan yang didatangi, sampai anak bernama Senja lewat kelahiran atau adopsi. Pasangan dan Senja tinggal di rumah pemain. Belum ada perceraian, dan pemain hanya bisa punya satu anak. Aturan di `src/core/keluarga.ts`, naskah di `cerita/keluarga.txt`
- **Dock laptop:** tidak bisa digeser. Isinya Email, Tugas, Papan, Rencana, Whensapp, Jelajah, dan Agensi kalau sudah punya. Aplikasi lain jadi ikon di layar laptop, dan tombol Semua kembali ke sana. Aplikasi lain yang sedang dibuka muncul sementara di ujung dock, paling banyak dua
- **Ikan danau:** 17 tangkapan dalam enam tingkat (biasa, bagus, langka, emas, purba, legenda) ditambah dua barang bekas. Tiap ikan punya ukuran dalam cm yang memengaruhi harga, dari Rp2.500 sampai sekitar Rp1,2 juta. Setelah didapat, ikannya ditampilkan dari dekat, lalu semua dijual ke warga. Ikan biasa dan bagus paling banyak laku Rp60.000 sehari, yang langka ke atas selalu laku tapi hanya muncul di tiga kali mancing pertama tiap hari. Ada koleksi dengan rekor ukuran. Aturan di `src/core/ikan.ts`, bentuknya dipahat kode di `src/render/ikan.ts`, lihat semua lewat `tools/qa/ikan.html`
- **Perjalanan dan Ngojek:** pindah kawasan lewat kendaraan sendiri, Ngojek motor atau mobil (aplikasi di HP atau dari peta), atau jalan kaki yang selalu gratis. Perjalanannya adegan 3D sekitar 5 detik dari mata pemain: dibonceng, duduk di kursi belakang, menyetir, mengayuh, atau berjalan. Pemandangan mengikuti asal dan tujuan, malam, dan hujan. Bisa dilewati. Ada lima pengemudi, bintang, dan tip. Aturan di `src/core/perjalanan.ts`, adegan di `src/render/Jalan.tsx`. Uji dengan `node tests/e2e/jalan.mjs`
- **Temu klien:** mulai level 4, kadang ada klien yang mengajak ketemu hari itu juga di tempat dan jam tertentu. Telat lebih dari 15 menit honornya dipotong, tidak datang membuat klien pulang. Pertemuannya berupa percakapan dengan tiga pilihan. Aturan di `src/core/temu.ts`
- **Drama Nyetok:** 12 akun, masing-masing empat episode dengan gaya gambar sendiri, digambar kode (`src/ui/drama.ts`), naskah di `src/content/drama.json`. Enam episode baru tiap hari, berulang setelah episode keempat. Belum ada suaranya
- **Lahanku:** lahan pribadi di ujung Gang Kenanga, terbuka dari level 1 dan hanya bisa dikunjungi teman. Ada 34 barang (bersantai, kegiatan, pagar, hiasan, pohon) yang ditaruh, didorong, ditarik, diputar, atau diangkat oleh karakter sendiri. Barang bisa dipakai: duduk, rebahan, main musik, seduh kopi, latihan, dan lihat bintang jatuh di malam hari. Aplikasi Lahanku di HP berisi tas, toko, dan kebun. Aturan di `src/core/lahan.ts`, gerakan di `src/render/lahan.ts`, model di `src/render/town/lahan.ts`. Uji dengan `node tests/e2e/lahan.mjs`
- **Berkunjung ke lahan teman:** lewat Whensapp atau tab Tamu di Lahanku, juga saat pemiliknya offline. Tamu bisa memakai barang, menyiram seluruh kebun, dan menulis di buku tamu, tapi tidak bisa memindah atau mengambil apa pun. Pemilik bisa menutup lahannya dan menghapus tulisan. Server hanya menyimpan tata letak barang dan tanaman. Aturan di `worker/lahan.js` dan `worker/whens.js`. Uji dengan `node tests/e2e/kunjung.mjs` (server lokal, belum dengan pemain sungguhan)
- **Berkebun:** delapan tanaman, paling banyak 30 petak. Tumbuh satu tahap tiap malam kalau disiram atau kena hujan, tidak pernah mati. Hasilnya dijual ke warga, paling banyak Rp40.000 sehari
- **Pegang perabot di kamar:** tombol Pegang muncul di dekat perabot lantai, aturannya sama dengan Tata kamar. Karpet dan hiasan dinding tetap lewat Tata kamar
- **Layar tetap menyala:** layar HP tidak mati selama game terbuka, bisa dimatikan di menu Jeda
- **Popup uang masuk:** setiap pemasukan (invoice, gaji, bonus, misi, jualan) menampilkan struk berisi jumlah, asal, dan saldo. Beberapa pembayaran sekaligus digabung dalam satu popup
- **Mimpi:** saat tidur malam. Mimpi buruk muncul kalau ada tugas lewat atau dekat tenggat, atasan micromanage, atau suasana hati di bawah 30, paling sering tiap tiga malam: usir bayangan klien dengan senter 40 detik, ambil hantu berpesan emas untuk petunjuk tugas. Mimpi indah muncul kalau tidak ada beban, paling sering tiap empat malam. Bisa dilewati, tidak pernah mengurangi uang atau tugas, dan bisa diulang di Arkade. Aturannya di `src/core/mimpi.ts`
- **Suara:** 46 efek rekaman, suara bicara dan tujuh ekspresi tokoh, suasana sekitar menurut tempat, jam, dan cuaca, suara tiap hewan, serta tujuh lagu yang bisa dipilih. iPhone tetap berbunyi saat mode senyap. Sumber dan lisensi di `docs/08-suara.md`
- **Malam yang berjalan:** saat tidur, langit berganti dari malam ke pagi sekitar 11 detik, avatar tetap rebahan sampai pagi, membuka mata, lalu bangun. Bisa dilewati

## Pemeran cerita

| Tokoh | Peran |
|---|---|
| Raka | Teman, penjaga toko kebutuhan |
| Pak Bimo | Mentor Ruang Sosmed di dalam game (tokoh fiktif) |
| Kak Laras | Pemilik Kopi Tepi Gang, klien proyek UMKM |
| Bu Tari | Pembuat kue, klien pertama |
| Kakek Wiryo, Nenek Asih | Tetangga |

## Sebagian

| Fitur | Keadaan |
|---|---|
| Pasar Rakyat, Kampus Nayanika, Distrik Agensi | Ada di peta dengan tanda Segera hadir, belum bisa dimasuki |
| Materi Ruang Sosmed | Ditulis untuk game berdasarkan topik umum situsnya. Situs ruangsosmedid.com sedang ditutup untuk pengembangan pada 30 Desember 2026, jadi daftar kelas aslinya belum bisa dicocokkan |
| Video | Tanpa suara. Disimpan di browser perangkat yang dipakai, tidak ikut pindah perangkat |
| Lamaran kerja | Bisa dikirim dan dibalas, belum ada wawancara dan jam kantor |
| 17 NPC | Ada obrolan ringan, belum punya misi |
| 10 bab | Bab 1 sampai 5 punya cerita lengkap. Bab 6 sampai 10 baru satu adegan cerita per bab, sisanya syarat pencapaian |

## Antrean: brief SOCIALVILLE

Teks lengkap di `Just Posting/brief-socialville.md`.

| Fase | Sudah ada | Yang perlu dibuat |
|---|---|---|
| 1. Kota, kebutuhan, rumah, pesanan lepas | Enam lokasi, peta, kebutuhan, rumah, misi awal, pekerjaan lepas | Tiga distrik tersisa, stres dan kesehatan, pembuat proyek acak |
| 2. Riset, naskah, copywriting, desain, publikasi, analitik | Naskah, caption, poster, kalender, laporan, publikasi lewat HP | Riset konten, tingkat kesulitan |
| 3. Pendidikan, keahlian, portofolio, lamaran, agensi | Ruang Sosmed, keahlian, portofolio, sertifikat, lamaran | Wawancara, jam kantor |
| 4. Multi-klien, tim, kampanye, KPI, promosi | Perubahan lingkup, revisi, multiakun | Rencana kampanye, krisis, manajemen tim |
| 5. Agensi sendiri | Belum ada | Rekrutmen, gaji, delegasi, laporan keuangan |

## Belum diuji

- Ponsel dan iPad fisik. Pengujian memakai ukuran layarnya di Chromium
