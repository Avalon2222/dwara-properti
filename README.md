# Dwara Properti

**Enam perumahan pilihan. Satu pintu untuk menemukannya.** Situs agen properti perumahan dengan tur rumah yang digerakkan gulir: dari deretan perumahan, kamera mendekat ke satu rumah, pintunya terbuka, lalu berjalan dari ruang keluarga sampai kamar tidur.

**Demo:** https://dwara-properti.vercel.app

> **Proyek konsep** rancangan [ADFA STONES](https://adfa-stones.vercel.app/?ref=dwara-properti). Dwara adalah nama contoh. Perumahan, pengembang, harga, stok kavling, testimoni, dan alamat di dalamnya adalah data contoh untuk memperlihatkan cara kerja situsnya.

![Beranda](docs/screenshots/beranda.jpg)

## Tur rumah lewat gulir

Bagian pembuka bukan video. Setiap adegan adalah beberapa foto yang digabung oleh satu shader WebGL, dan posisinya sepenuhnya ditentukan oleh posisi gulir, jadi bisa dimaju-mundurkan sesuka hati.

| Tahap | Yang terjadi |
| --- | --- |
| Kisi perumahan | Enam perumahan tampil sebagai kisi foto yang bisa diklik |
| Mendekat | Satu ubin membesar sampai memenuhi layar |
| Pintu | Pintu terbuka dan interior terlihat di baliknya |
| Ruang demi ruang | Dinding bergeser ke samping atau naik ke lantai atas, lengkap dengan nama dan ukuran ruang |
| Kembali | Gambar mengecil lagi menjadi kisi, lalu halaman berlanjut |

Ada tiga adegan dengan tiga cara masuk yang berbeda: pintu kayu berengsel di Kayana Terrace, pintu kaca geser di Sagara Villas, dan berjalan ke arah cahaya lampu teras di Lembayung Dago.

| Pintu terbuka | Di dalam rumah |
| --- | --- |
| ![Pintu terbuka](docs/screenshots/tur-pintu.jpg) | ![Interior](docs/screenshots/tur-interior.jpg) |

Hal teknis yang dijaga:

- Foto kecil dimuat lebih dulu, versi tajam menyusul saat adegannya mendekat, lalu dilepas lagi dari memori saat sudah jauh.
- Layar tegak memakai potongan foto tersendiri, jadi di ponsel tidak ada foto lanskap yang dipaksa.
- Tanpa WebGL, tanpa JavaScript, atau dengan pengaturan "kurangi gerakan", bagian ini tampil sebagai kisi foto biasa dan seluruh isi halaman tetap bisa dibaca.

## Fitur

- **Cari unit.** Saring 13 tipe rumah menurut kota, perumahan, anggaran, jumlah kamar, jumlah lantai, status, dan kolam pribadi. Filter tersimpan di alamat halaman, jadi hasil pencarian bisa dibagikan.
- **Site plan interaktif.** Setiap perumahan punya peta kavling: tersedia, dipesan, atau terjual. Klik kavling untuk melihat luas tanah, harga dengan premi posisi (hook, tepi taman), dan perkiraan cicilannya.
- **Denah interaktif.** Denah tiap tipe digambar dari data, per lantai, dengan ukuran setiap ruang dan foto interiornya.
- **Simulasi KPR.** Dua arah: dari harga rumah ke cicilan, atau dari penghasilan ke harga rumah yang wajar. Bunga tetap di awal lalu mengambang, rincian biaya akad (BPHTB, notaris, provisi, asuransi), dan grafik sisa pokok pinjaman.
- **Bandingkan dan simpan.** Sampai tiga tipe berdampingan dengan nilai terbaik di tiap baris diberi tanda. Tautan perbandingan bisa dibagikan. Unit favorit tersimpan di peramban, tanpa akun.
- **Jadwal survei.** Formulir dengan jam yang sudah terisi, kode pemesanan, pesan WhatsApp yang tersusun otomatis, dan berkas kalender `.ics`.
- **Galeri interior** semua tipe dengan tampilan layar penuh.
- **Asisten "Dara".** Tulis "rumah 3 kamar di Bandung di bawah 4 M" atau "cicilan Tipe Loft kalau uang muka 30%" dan jawabannya datang bersama kartu unit, kartu simulasi, atau tabel perbandingan, dengan tombol yang langsung mengisi pencarian, simulasi KPR, atau formulir survei.
- **Dua bahasa**, Indonesia dan Inggris. Tanpa pelacak, tanpa cookie pihak ketiga, font di-host sendiri.

| Cari unit | Simulasi KPR |
| --- | --- |
| ![Cari unit](docs/screenshots/cari-unit.jpg) | ![Simulasi KPR](docs/screenshots/simulasi-kpr.jpg) |

| Site plan | Denah |
| --- | --- |
| ![Site plan](docs/screenshots/site-plan.jpg) | ![Denah](docs/screenshots/denah.jpg) |

| Asisten | Tampilan ponsel |
| --- | --- |
| ![Asisten](docs/screenshots/asisten.jpg) | ![Tampilan ponsel](docs/screenshots/ponsel.jpg) |

## Asisten yang berhitung, bukan menebak

Semua angka di jawaban asisten dihitung mesin yang sama dengan yang dipakai halaman: pencarian, simulasi KPR, dan stok kavling. Alurnya:

1. Mesin aturan (`src/lib/chat/mesin.ts`) membaca pesan, mengingat konteks obrolan, lalu menyusun jawaban lengkap dengan kartu dan tombolnya.
2. Kalau `GROQ_API_KEY` tersedia, model bahasa menulis ulang kalimat pembukanya supaya lebih luwes. Kartu dan tombol tidak pernah datang dari model.
3. Balasan model diperiksa (`src/lib/chat/model.ts`). Balasan yang memuat nominal atau persen di luar data, tipe rumah yang tidak sedang dibahas, nomor telepon, atau janji seperti "harga pasti naik" ditolak, dan kalimat dari mesin yang dipakai.

Tanpa kunci API asisten tetap bekerja penuh. Pertanyaan "ini agen sungguhan?" selalu dijawab jujur: proyek konsep.

## Mode demo dan mode resmi

Satu sakelar di `src/content/site.ts` menentukan perilaku situs:

```ts
official: false,
```

| | `official: false` (sekarang) | `official: true` |
| --- | --- | --- |
| Keterangan "Proyek konsep" | Tampil di bagian atas dan footer | Hilang |
| Tombol WhatsApp | Membuka WhatsApp tanpa nomor tujuan | Langsung ke nomor agen |
| Mesin pencari | Diminta tidak mengindeks | Boleh mengindeks |

## Data

Semua isi halaman tinggal di `src/content/` dan mudah diganti:

| Berkas | Isi |
| --- | --- |
| `site.ts` | Nama, kontak, sakelar demo, asumsi simulasi KPR |
| `estates.ts` | Enam perumahan: lokasi, fasilitas, akses, progres pembangunan, promo |
| `units.ts` | Tiga belas tipe rumah: harga, luas, kamar, status, foto tiap ruang |
| `faq.ts` | Tanya jawab, sekaligus kata kunci yang dikenali asisten |
| `people.ts` | Testimoni, agen, dan langkah pembelian |

Site plan (`src/lib/siteplan.ts`) dan denah (`src/lib/denah.ts`) dibangun dari data itu, jadi cukup mengubah datanya.

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Perintah lain:

```bash
npm test           # tes mesin KPR, pencarian, site plan, denah, alur tur, survei, dan asisten
npm run typecheck
npm run build
```

Variabel lingkungan bersifat opsional. Untuk menyalakan model bahasa di asisten, salin `.env.example` menjadi `.env.local`, lalu isi `GROQ_API_KEY` dengan kunci dari [console.groq.com](https://console.groq.com/keys). Di Vercel, tambahkan variabel yang sama di pengaturan proyek lalu deploy ulang.

## Struktur

```
src/app          halaman dan rute /api/chat
src/components   komponen antarmuka
src/content      data perumahan, tipe, dan teks
src/film         tur gulir: alur waktu, tata letak, shader
src/lib          KPR, pencarian, site plan, denah, survei, asisten
scripts          pengolah foto
tests            tes dengan node:test
```

## Foto

Foto rumah dan interior berasal dari [Unsplash](https://unsplash.com) dan dipakai sesuai [Lisensi Unsplash](https://unsplash.com/license). Daftar ID tiap foto ada di `scripts/olah-foto.py`, yang juga memotong dan mengecilkannya menjadi berkas WebP. Foto dipakai sebagai ilustrasi dan tidak menggambarkan perumahan sungguhan.

## Lisensi

Kode dirilis dengan lisensi [MIT](LICENSE).

## 🇬🇧 In English

**Six curated estates. One door to find yours.** A residential property agency site built around a scroll-driven home tour: from a wall of estates, the camera closes in on one house, the door opens, and you walk from the living room to the bedroom.

**Demo:** https://dwara-properti.vercel.app/?lang=en

> A **concept project** by [ADFA STONES](https://adfa-stones.vercel.app/?ref=dwara-properti). Dwara is a sample name. The estates, developers, prices, lot stock, testimonials, and addresses are sample data that show how the site works.

What is inside:

- **Scroll-driven home tour.** Not a video: a handful of photos composed by one WebGL shader and driven entirely by scroll position. Three scenes, three ways in: a hinged timber door, a sliding glass door, and a walk towards the porch light. Falls back to a plain photo grid without WebGL, without JavaScript, or with reduced motion.
- **Unit search** across 13 home types with filters kept in the URL.
- **Interactive site plans** with lot status, position premiums, and payment estimates.
- **Interactive floor plans** generated from data, with room sizes and photos.
- **Mortgage calculator** in two directions (price to payment, income to price), with fixed-then-floating rates, closing costs, and a loan balance chart.
- **Compare and shortlist**, a **site-visit form** with booking code, WhatsApp message, and `.ics` file, and an **interior gallery**.
- **"Dara", an assistant that calculates.** A rule engine reads the message and builds the answer with cards and action buttons. With a `GROQ_API_KEY`, a language model only rewrites the opening sentence, and any reply containing amounts, percentages, home types, phone numbers, or promises outside the data is rejected.
- **Bilingual** (Indonesian and English), no trackers, self-hosted fonts.

Run it with `npm install` and `npm run dev` (Node.js 22+). Tests: `npm test`.

Photos are from [Unsplash](https://unsplash.com) under the [Unsplash License](https://unsplash.com/license); the photo IDs are listed in `scripts/olah-foto.py`. Code is released under the [MIT](LICENSE) license.
