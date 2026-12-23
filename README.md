# Website NOA Omakase

Website profil NOA Omakase, Jl. Menteng Raya No. 37, Menteng, Jakarta. Satu halaman, dua bahasa (Inggris dan Indonesia), dengan animasi 3D yang mengikuti gulir.

## Membuka website

Klik dua kali **`Buka Website NOA.bat`**. Browser terbuka sendiri di `http://localhost:4173`. Biarkan jendela hitamnya terbuka selama melihat website. Bila jendela itu masih menyala, klik dua kali lagi cukup membuka browsernya.

`dist/index.html` tidak bisa dibuka langsung dengan klik dua kali, karena browser melarang modul 3D dimuat dari berkas lokal.

## Memasang di internet

Situs di https://noaomakase.com dibangun otomatis oleh GitHub Pages setiap kali ada perubahan masuk ke cabang `main` di repositorinya. Tidak ada yang perlu diunggah dengan tangan.

Bila pindah domain atau hosting:

1. Ganti `SITE_URL` di baris atas `vite.config.js`. Alamat ini membuat gambar pratinjau muncul saat tautan dibagikan di WhatsApp dan Instagram.
2. Jalankan `npm run build`.
3. Unggah seluruh isi folder `dist/` ke hosting apa pun (Netlify, Vercel, Cloudflare Pages, cPanel). Tidak perlu server atau database.

## Mengubah isi

| Yang ingin diubah | Berkas |
| --- | --- |
| Nomor WhatsApp, jam buka, batas jumlah tamu, acara | `src/content/facts.js` (halaman, formulir, dan data Google ikut berubah) |
| Nama, urutan, dan cerita hidangan di bab "The evening" | `src/content/courses.js` |
| Nigiri yang bisa diputar | `src/content/pieces.js` |
| Enam langkah membuat nigiri | `src/content/steps.js` |
| Teks bahasa Inggris | `src/sections/*.html` |
| Teks bahasa Indonesia | `src/content/id.js` |
| Pesan status dan formulir | `src/content/messages.js` |
| Alamat | `src/sections/reserve.html`, `src/sections/header.html`, `index.html` |
| Warna dan huruf | `src/styles/base.css` |

Sesudah mengubah: `npm test`, lalu `npm run build`. Tes akan memberi tahu bila ada teks yang belum diterjemahkan. Bila menambah huruf Jepang atau huruf Latin bergaris atas (seperti di "dōzo"), jalankan juga `npm run fonts`.

Yang perlu perhatian:

- **Acara.** Pengumuman Natal hilang sendiri setelah 25 Desember 2026 pukul 23.00 WIB. Acara berikutnya cukup ditambahkan ke `EVENTS` di `facts.js`, lengkap dengan tanggal, teks dua bahasa, dan foto.
- **Hari libur.** Ubah `OPENING.days` di `facts.js`, lalu sesuaikan juga tulisan "Tuesday to Sunday" dan "Closed on Mondays" di `nigiri.html`, `reserve.html`, `index.html`, `id.js`, dan `messages.js`.
- **Foto hidangan baru.** Hidangan 3D butuh foto tanpa latar dan data kedalaman, jadi menambah hidangan yang belum punya foto perlu bantuan pengembang. Begitu juga foto rumah dan foto kartu menu di awal "Satu malam": pasangannya ada di `public/data/`, tiap ruangan punya peta kedalaman `*-near.webp`, dan `facade-plate.webp` adalah dinding rumah tanpa pepohonan yang terlihat saat kamera melewati taman. Lobi dan konter punya dua foto: yang melebar untuk layar lebar, yang tegak (`*-tall.webp`) untuk ponsel dan jendela yang hampir persegi.
- **Setelah mengganti foto rumah, nigiri, atau kartu menu**, jalankan `npm run photos:blur`. Versi buramnya tampil lebih dulu selama foto diunduh.
- **Layanan luar** seperti Google Analytics. Situs ini hanya mengizinkan berkasnya sendiri. Tambahkan alamat layanannya ke `CONTENT_POLICY` di `vite.config.js`.

## Perintah

| Perintah | Guna |
| --- | --- |
| `npm run dev` | Mode pengembangan dengan pembaruan langsung |
| `npm run build` | Membuat folder `dist/` siap unggah |
| `npm run preview` | Melihat hasil `dist/` |
| `npm test` | Tes logika: jam buka, formulir, terjemahan, alur adegan |
| `npm run test:e2e` | Tes di Google Chrome: halaman, bahasa, reservasi, susunan di 14 ukuran layar, tanpa 3D, jaringan lambat |
| `npm run fonts` | Menyusun ulang font mini (huruf Jepang dan huruf bergaris atas) setelah menambah huruf baru |
| `npm run photos:blur` | Menyusun ulang versi buram foto pengganti (`src/styles/blur.css`), butuh Google Chrome |

## Susunan kode

```
src/
  main.js          menyalakan semua bagian
  content/         fakta, menu, dan terjemahan
  sections/        HTML dan perilaku tiap bagian halaman
  styles/          satu CSS per bagian
  lib/             logika murni yang diuji (jam buka, reservasi, matematika)
  three/           adegan 3D, satu folder per bab
    stage.js       satu kanvas untuk semua bab, menurunkan ketajaman bila perangkat lambat
    scene-loader.js  memuat tiap bab saat hampir terlihat, dan memuat ulang bila GPU terputus
    travel.js      menentukan bab mana yang perlu dimuat dari arah dan kecepatan gulir
    overscan.js    melanjutkan gambar sampai ke bawah bilah browser di ponsel
    shared/photo-depth.js     foto biasa yang diberi kedalaman, dipakai rumah dan awal "Satu malam"
    shared/photo-surface.js   mencari tepi benda per piksel, supaya tepinya setajam fotonya
    shared/shape-switch.js    memilih foto melebar atau tegak menurut bentuk layar
    shared/texture-upload.js  mengirim foto besar ke GPU sedikit demi sedikit supaya gulir tidak tersendat
tools/             pembuat data nasi, font Jepang, dan foto buram, tidak ikut diunggah
```

Adegan 3D dibangun dengan three.js. Nigiri pembuka sepenuhnya geometri 3D: setiap butir nasi dihitung satu per satu agar tidak saling menembus. Hidangan lain dan ruangan memakai foto asli NOA yang diberi kedalaman.

Dua variabel CSS mengatur tepi layar di ponsel. `--shore` adalah warna tepi tiap bagian: gambar melebur ke warna itu, dan bilah browser ikut memakainya. `--ledge` adalah tinggi bilah bawah, sehingga teks selalu berada di atasnya.

Pengunjung dengan setelan "kurangi gerakan" mendapat versi tenang, dan perangkat tanpa kartu grafis, termasuk komputer penguji Google PageSpeed, mendapat foto sebagai ganti adegan 3D. Di jaringan lambat halamannya terbuka dengan foto paling lama 2,5 detik setelah diminta, lalu adegan 3D menggantikannya begitu siap.

## Sumber isi

Fakta diambil dari Linktree dan unggahan resmi @noaomakase, dibaca Desember 2026. Foto dan video berasal dari folder `RAW DATA PHOTO VIDEO`. Sebagian foto diperbesar atau dipisahkan dari latarnya dengan model AI lokal (Swin2SR, BiRefNet, Depth Anything V2 Small); isi hidangannya tidak diubah.

Empat gambar belum punya foto asli beresolusi tinggi: tampak depan, lobi, dan konter versi melebar, serta serat daging tuna. Keempatnya disusun dari banyak frame video 1916×1080 yang digabung lalu dipertajam, jadi detail terkecilnya sebagian hasil rekonstruksi (serat halus daging tuna ditambahkan mengikuti arah seratnya). Bila foto aslinya tersedia (sisi panjang minimal 3000 piksel), ganti gambar-gambar ini lebih dulu.
