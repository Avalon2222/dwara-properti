import { tx } from "../lib/types.ts";
import type { Text } from "../lib/types.ts";

/** Nama dan kutipan di bawah ini contoh. Tidak ada orang sungguhan di baliknya. */
export const voices: { quote: Text; name: string; detail: Text }[] = [
  {
    quote: tx(
      "Kami survei tiga perumahan dalam satu hari. Yang membuat yakin, hitungan cicilan di situs hampir sama dengan angka yang akhirnya disetujui bank.",
      "We viewed three estates in a single day. What convinced us was that the instalment on the site was almost the same as what the bank finally approved.",
    ),
    name: "Dimas dan Laras",
    detail: tx("Tipe Loft, Kayana Terrace", "Tipe Loft, Kayana Terrace"),
  },
  {
    quote: tx(
      "Saya tinggal di Balikpapan dan baru melihat rumahnya langsung saat serah terima. Laporan progres bulanan dengan foto membuat saya tenang.",
      "I live in Balikpapan and only saw the house in person at handover. The monthly progress reports with photos kept me at ease.",
    ),
    name: "Yoga Pratama",
    detail: tx("Sagara 9, Sagara Villas", "Sagara 9, Sagara Villas"),
  },
  {
    quote: tx(
      "Denah dan site plan-nya bisa diklik, jadi sebelum survei saya sudah tahu kavling mana yang mau dilihat. Surveinya hanya satu jam.",
      "The floor plan and site plan are clickable, so I knew which lots to see before the viewing. The visit took just an hour.",
    ),
    name: "Ratna Wulandari",
    detail: tx("Tipe Senja, Lembayung Dago", "Tipe Senja, Lembayung Dago"),
  },
];

export const agents: { name: string; area: Text; tahun: number; fokus: Text }[] = [
  { name: "Nadia Prameswari", area: tx("Bekasi dan Jakarta Timur", "Bekasi and East Jakarta"), tahun: 9, fokus: tx("Rumah pertama dan KPR", "First homes and mortgages") },
  { name: "Raka Mahendra", area: tx("Serpong dan Depok", "Serpong and Depok"), tahun: 12, fokus: tx("Vila dan rumah keluarga besar", "Villas and large family homes") },
  { name: "Sekar Ayuningtyas", area: tx("Bandung dan Bogor", "Bandung and Bogor"), tahun: 7, fokus: tx("Rumah di kawasan perbukitan", "Homes in the hills") },
];

export const steps: { icon: string; title: Text; body: Text; lama: Text }[] = [
  {
    icon: "chat",
    title: tx("Cerita kebutuhan", "Tell us what you need"),
    body: tx("Lewat chat atau telepon. Kami menyaring tipe yang cocok dengan anggaran, lokasi kerja, dan jumlah anggota keluarga.", "By chat or phone. We shortlist types that fit your budget, commute, and household size."),
    lama: tx("30 menit, gratis", "30 minutes, free"),
  },
  {
    icon: "pin",
    title: tx("Survei lokasi", "Visit the estate"),
    body: tx("Konsultan mendampingi di lokasi, membawa site plan, daftar kavling tersedia, dan salinan dokumen legal.", "A consultant meets you on site with the site plan, the list of available lots, and copies of the legal documents."),
    lama: tx("90 menit per perumahan", "90 minutes per estate"),
  },
  {
    icon: "key",
    title: tx("Pesan kavling", "Reserve a lot"),
    body: tx("Booking fee Rp 10 juta menahan kavling pilihan selama 14 hari sambil berkas KPR disiapkan.", "A booking fee of IDR 10 million holds your chosen lot for 14 days while the mortgage file is prepared."),
    lama: tx("Hari yang sama", "Same day"),
  },
  {
    icon: "bank",
    title: tx("Ajukan KPR", "Apply for the mortgage"),
    body: tx("Berkas diajukan ke beberapa bank sekaligus. Anda memilih penawaran dengan bunga dan biaya terbaik.", "Your file goes to several banks at once. You choose the offer with the best rate and fees."),
    lama: tx("7 sampai 14 hari kerja", "7 to 14 working days"),
  },
  {
    icon: "doc",
    title: tx("Akad di notaris", "Sign at the notary"),
    body: tx("Penandatanganan akad kredit dan akta jual beli. Unit indent mulai dibangun setelah tahap ini.", "You sign the loan agreement and the deed of sale. Built-to-order homes start construction after this step."),
    lama: tx("Satu kali pertemuan", "One meeting"),
  },
  {
    icon: "home",
    title: tx("Serah terima", "Handover"),
    body: tx("Rumah diperiksa bersama dengan daftar periksa 60 butir. Catatan perbaikan diselesaikan sebelum kunci diserahkan.", "We inspect the home together against a 60-point checklist. Any snags are fixed before the keys change hands."),
    lama: tx("Siap huni: 30 hari setelah akad", "Ready homes: 30 days after signing"),
  },
];
