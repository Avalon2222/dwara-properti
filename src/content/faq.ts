import { tx } from "../lib/types.ts";
import type { Text } from "../lib/types.ts";

export type Faq = { id: string; q: Text; a: Text; kata: string[] };

/** Kebijakan di bawah ini contoh untuk proyek konsep. `kata` dipakai asisten untuk mengenali pertanyaan. */
export const faq: Faq[] = [
  {
    id: "jasa",
    q: tx("Apakah pembeli membayar jasa Dwara?", "Do buyers pay Dwara a fee?"),
    a: tx(
      "Tidak. Jasa kami dibayar pengembang setelah akad, jadi harga yang Anda lihat sama dengan harga di kantor pemasaran perumahan.",
      "No. Developers pay our fee after signing, so the price you see matches the price at the estate's own sales office.",
    ),
    kata: ["biaya jasa", "komisi", "fee agen", "bayar agen", "gratis", "agent fee", "commission", "jasa dwara"],
  },
  {
    id: "ppn",
    q: tx("Apakah harga sudah termasuk PPN?", "Do prices include VAT?"),
    a: tx(
      "Sudah. Harga di situs ini termasuk PPN. Yang belum termasuk adalah BPHTB, biaya notaris, dan biaya KPR, yang perkiraannya bisa dilihat di simulasi KPR.",
      "Yes. Prices here include VAT. They exclude the acquisition duty (BPHTB), notary fees, and mortgage fees, which the mortgage calculator estimates.",
    ),
    kata: ["ppn", "pajak", "termasuk pajak", "vat", "tax"],
  },
  {
    id: "booking",
    q: tx("Berapa booking fee, dan apakah bisa kembali?", "How much is the booking fee, and is it refundable?"),
    a: tx(
      "Rp 10 juta untuk semua tipe, dan kavling ditahan 14 hari. Uang kembali penuh bila pengajuan KPR ditolak bank. Bila batal atas keinginan sendiri setelah 14 hari, booking fee hangus.",
      "IDR 10 million for every type, and the lot is held for 14 days. It is fully refunded if the bank declines your mortgage. If you cancel by choice after 14 days, the fee is forfeited.",
    ),
    kata: ["booking fee", "booking", "tanda jadi", "uang tanda", "utj", "refund", "kembali", "hangus", "reservation fee"],
  },
  {
    id: "indent",
    q: tx("Apa beda unit siap huni dan indent?", "What is the difference between ready and built-to-order homes?"),
    a: tx(
      "Unit siap huni sudah berdiri dan bisa ditempati setelah akad. Unit indent dibangun setelah akad, dengan lama pembangunan 6 sampai 14 bulan tergantung tipe. Progresnya kami laporkan tiap bulan lengkap dengan foto.",
      "Ready homes are already built and can be occupied after signing. Built-to-order homes start after signing and take 6 to 14 months depending on the type. We report progress monthly, with photos.",
    ),
    kata: ["indent", "inden", "siap huni", "ready stock", "berapa lama bangun", "lama pembangunan", "built to order", "ready to move"],
  },
  {
    id: "legal",
    q: tx("Bagaimana legalitas perumahannya?", "What about the legal paperwork?"),
    a: tx(
      "Kami hanya memasarkan perumahan yang sertifikat induknya sudah dipecah per kavling dan sudah memiliki PBG. Salinan dokumen bisa Anda periksa saat survei, sebelum membayar apa pun.",
      "We only list estates whose master title has been split per lot and that hold a building approval (PBG). You can inspect copies during the viewing, before paying anything.",
    ),
    kata: ["legalitas", "sertifikat", "shm", "shgb", "imb", "pbg", "surat", "legal", "certificate", "title"],
  },
  {
    id: "bank",
    q: tx("KPR-nya lewat bank mana?", "Which banks handle the mortgage?"),
    a: tx(
      "Kami mendampingi pengajuan ke beberapa bank sekaligus, lalu Anda memilih penawaran terbaik. Bunga di simulasi adalah asumsi umum, bukan penawaran bank tertentu.",
      "We help you apply to several banks at once, then you pick the best offer. The rates in the calculator are general assumptions, not any specific bank's offer.",
    ),
    kata: ["bank mana", "bank apa", "kerja sama bank", "which bank", "syariah", "bank"],
  },
  {
    id: "biaya",
    q: tx("Biaya apa saja di luar harga rumah?", "What costs come on top of the price?"),
    a: tx(
      "BPHTB 5%, biaya notaris dan balik nama sekitar 1,25%, provisi bank 1%, asuransi jiwa dan kebakaran sekitar 1,5% dari pinjaman, serta iuran lingkungan bulanan setelah serah terima.",
      "Acquisition duty of 5%, notary and title transfer of about 1.25%, a 1% bank provision, life and fire insurance of about 1.5% of the loan, and a monthly estate fee after handover.",
    ),
    kata: ["biaya lain", "biaya tambahan", "bphtb", "notaris", "ajb", "balik nama", "provisi", "ipl", "iuran", "extra cost", "closing cost", "fees"],
  },
  {
    id: "survei",
    q: tx("Bisakah survei di akhir pekan?", "Can I view on a weekend?"),
    a: tx(
      "Bisa. Survei tersedia setiap hari dengan lima pilihan jam, dari 09.00 sampai 17.00 WIB. Akhir pekan lebih cepat penuh, jadi sebaiknya pesan beberapa hari sebelumnya.",
      "Yes. Viewings run every day with five time slots, from 09.00 to 17.00 WIB. Weekends fill up faster, so book a few days ahead.",
    ),
    kata: ["akhir pekan", "sabtu", "minggu", "weekend", "jam survei", "jam buka"],
  },
  {
    id: "ubah",
    q: tx("Bisakah denah atau material diubah?", "Can the layout or materials be changed?"),
    a: tx(
      "Untuk unit indent, perubahan kecil seperti posisi sekat, titik listrik, dan pilihan lantai bisa diajukan sebelum pekerjaan struktur dimulai. Perubahan fasad tidak diizinkan supaya tampilan kawasan tetap seragam.",
      "On built-to-order homes, small changes such as partition positions, power points, and flooring can be requested before structural work begins. Facade changes are not allowed, to keep the streetscape consistent.",
    ),
    kata: ["ubah denah", "custom", "kustom", "renovasi", "ganti material", "modifikasi", "change layout", "customise", "customize"],
  },
  {
    id: "garansi",
    q: tx("Apakah ada garansi bangunan?", "Is there a building warranty?"),
    a: tx(
      "Ada. Pengembang memberi masa pemeliharaan 6 bulan untuk perbaikan kecil dan garansi struktur 5 tahun sejak serah terima.",
      "Yes. Developers provide a 6-month maintenance period for minor fixes and a 5-year structural warranty from handover.",
    ),
    kata: ["garansi", "jaminan", "retensi", "komplain", "warranty", "guarantee"],
  },
];
