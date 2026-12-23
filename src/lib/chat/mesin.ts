import { cities, estates, facilities } from "../../content/estates.ts";
import { faq } from "../../content/faq.ts";
import type { Faq } from "../../content/faq.ts";
import { kprDefault, site } from "../../content/site.ts";
import { units, unitsOf } from "../../content/units.ts";
import { hargaRingkas, jutaKeRupiah, rupiahPenuh, rupiahRingkas } from "../format.ts";
import type { IsiKpr, IsiSurvei } from "../jembatan.ts";
import { BATAS, kemampuan, rapikan, simulasi } from "../kpr.ts";
import { cicilanAwal, estateOf, hargaMulai, jumlahKamar, labelStatus } from "../ringkas.ts";
import { cari, filterKosong } from "../search.ts";
import type { Filter } from "../search.ts";
import { lotTermurah, stokEstate, stokUnit } from "../siteplan.ts";
import { JAM, LAMA_MENIT } from "../survei.ts";
import type { Estate, Lang, Unit } from "../types.ts";
import { baca, bacaSemuaEstate, bacaUnit, pola, rapi } from "./baca.ts";
import type { Bacaan } from "./baca.ts";

export type Turn = { role: "user" | "assistant"; text: string };

export type Niat = "sapa" | "konsep" | "kontak" | "banding" | "survei" | "mampu" | "kpr" | "stok" | "unit" | "estate" | "cari" | "faq" | "daftar" | "promo" | "lain";

export type Aksi =
  | { kind: "filter"; label: string; filter: Filter }
  | { kind: "kpr"; label: string; isi: IsiKpr }
  | { kind: "survei"; label: string; isi: IsiSurvei }
  | { kind: "tautan"; label: string; href: string };

export type Baris = { label: string; value: string };
export type Kartu = { title: string; lines: Baris[]; total?: Baris; note?: string };
export type Tabel = { names: string[]; rows: { label: string; values: string[] }[] };

export type Answer = {
  niat: Niat;
  /** Kalimat pembuka. Angka dan daftar ada di kartu. */
  text: string;
  /** Slug tipe yang ditampilkan sebagai kartu unit. */
  units?: string[];
  card?: Kartu;
  table?: Tabel;
  actions?: Aksi[];
  /** Pertanyaan lanjutan yang bisa diketuk. */
  hints?: string[];
};

const R = {
  konsep:
    /asli|beneran|benaran|sungguhan|nyata|fiktif|palsu|penipuan|\bscam|legit|genuine|\bfake|bohongan|abal|\breal\b(?! estate)|(?:agen|perusahaan|kantor|situs|web) resmi|resmi(?:kah| gak| nggak| tidak| ga)\b|official|proyek konsep|concept project|\bdemo\b|siapa (?:yang )?(?:buat|bikin|membuat)|who (?:made|built)|\badfa\b/,
  siapa: /siapa (?:kamu|anda|ini)|kamu siapa|anda siapa|who are you|(?:kamu|anda|are you|is this) (?:a |an )?(?:bot|robot|ai|manusia|human|orang)/,
  sapa: /^(?:hai|halo|hallo|helo|hello|hi|hey|pagi|siang|sore|malam|selamat (?:pagi|siang|sore|malam)|good (?:morning|afternoon|evening)|assalamualaikum|permisi|punten|tes|test|p)(?: (?:dara|kak|min|admin|there))?[\s!.,?]*$/,
  terima: /^(?:(?:oke|ok|okay|sip|siap|mantap|baik|noted)[\s,]*)?(?:terima kasih|terimakasih|makasih|thanks|thank you|thx|tq)[\s\w]{0,14}[!.]*$|^(?:oke|ok|okay|sip|siap|mantap|baik|noted)[\s!.]*$/,
  banding: /banding|compare|versus|\bvs\b|beda(?:nya)?\b|perbedaan|difference|mana yang lebih|which is better|pilih mana/,
  survei: /survei|survey|kunjung|\bvisit|viewing|lihat (?:lokasi|rumah|unit)(?:nya)? langsung|datang ke|jadwal|janji temu|appointment|schedule|cek lokasi/,
  bookingFee: /booking fee|tanda jadi|uang tanda|\butj\b|refund|hangus|reservation fee/,
  kontak: /whatsapp|\bwa\b|telepon|telpon|\btelp\b|nomor|hubungi|kontak|contact|\bcall\b|\bphone\b|email|kantor(?:nya)? (?:di ?)?mana|alamat kantor|agen manusia|human agent|customer service|\bcs\b|marketing(?:nya)?\b|sales(?:nya)?\b/,
  kpr: /\bkpr\b|cicil|angsur|nyicil|mortgage|installment|instalment|monthly payment|\bdp\b|uang muka|down ?payment|tenor|bunga|interest|kredit|\bloan\b|pinjam/,
  bunga: /bunga|interest|suku|\brate\b/,
  stok: /stok|stock|tersedia|ketersediaan|sisa(?:nya)?\b|masih ada|available|availability|kavling|\blots?\b|sold out|habis|terjual|\bleft\b/,
  fasilitas: /fasilitas|facilit|amenit|clubhouse|\bgym\b|kolam renang|taman|playground|jogging|musala|masjid|keamanan|security|cctv/,
  akses: /akses|access|dekat|jarak|berapa (?:menit|km|jauh)|\btol\b|toll|stasiun|station|\bkrl\b|\blrt\b|\bmrt\b|sekolah|school|rumah sakit|hospital|bandara|airport|\bmal+\b|lokasi(?:nya)?\b|location|where is|di ?mana|how far/,
  progres: /progres|progress|pembangunan|construction|serah terima|handover|kapan (?:jadi|selesai)|sudah (?:jadi|dibangun)/,
  promo: /promo|diskon|discount|cashback|potongan|bonus|subsidi|special offer|penawaran/,
  daftar:
    /(?:perumahan|cluster|proyek|kawasan)(?:nya)? (?:apa|mana)|(?:apa|mana) (?:saja|aja) (?:perumahan|proyek)|daftar perumahan|semua perumahan|what estates|which estates|all (?:the )?estates|list (?:of )?estates|ada di (?:kota )?mana|(?:di ?)?mana (?:saja|aja)|punya (?:perumahan|proyek) apa|what do you (?:sell|have)|jual apa/,
  cari: /cari|rekomendasi|recommend|sarankan|suggest|pilihan|looking for|\bfind\b|show me|\bwant\b|\bneed\b|butuh|\bmau\b|pengen|ingin|budget|anggaran|\bdana\b|\bada\b/,
  rumah: /rumah|unit|tipe|house|home|hunian|properti|property|villa|vila/,
  definisi: /apa (?:itu|beda|bedanya|perbedaan|maksud)|maksud(?:nya)?\b|artinya|what is|what does|difference|\bmean/,
  rinci: /harga|berapa|spesifikasi|spek|luas|denah|kamar|detail|foto|interior|price|how much|specs?\b|floor plan|size|rooms?\b/,
};

const jepit = (nilai: number, bawah: number, atas: number) => Math.min(atas, Math.max(bawah, nilai));
const gabung = (daftar: string[], lang: Lang) => (daftar.length <= 1 ? daftar.join("") : `${daftar.slice(0, -1).join(", ")}${daftar.length > 2 ? "," : ""} ${lang === "id" ? "dan" : "and"} ${daftar.at(-1)}`);

/** Pertanyaan umum yang paling cocok dengan sebuah pesan. */
export function cocokFaq(teks: string): Faq | undefined {
  // "Minggu" sebagai lama waktu bukan pertanyaan soal akhir pekan.
  const bersih = teks.replace(/(?:\d+|berapa|beberapa|satu|dua|tiga|empat|per|tiap|setiap)\s*minggu|seminggu|minggu (?:depan|ini|lalu)/g, " ");
  let terbaik: Faq | undefined;
  let skor = 0;
  for (const item of faq) {
    const jumlah = item.kata.filter((kata) => pola(kata).test(bersih)).length;
    if (jumlah > skor) {
      terbaik = item;
      skor = jumlah;
    }
  }
  return terbaik;
}

type Ingatan = { unit?: Unit; estate?: Estate; dp?: number; tenor?: number; harga?: number; cari?: Bacaan; daftar?: Unit[] };

const adaSaringan = (b: Bacaan) => Boolean(b.kota || b.harga || b.hargaMin || b.kt || b.lantai || b.kolam || b.status || b.urut);

const URUTAN: Record<string, number> = { pertama: 0, kedua: 1, ketiga: 2, satu: 0, dua: 1, tiga: 2, "1": 0, "2": 1, "3": 2, first: 0, second: 1, third: 2, one: 0, two: 1, three: 2, terakhir: -1, last: -1 };
const POLA_URUTAN = [
  /\byang (pertama|kedua|ketiga|terakhir)\b/g,
  /\b(?:nomor|no|opsi|pilihan) (pertama|kedua|ketiga|terakhir|satu|dua|tiga|[123])\b/g,
  /\bthe (first|second|third|last) (?:one|option|home|house|unit|type)\b/g,
  /\b(first|second|third|last) one\b/g,
  /\b(?:number|option) (one|two|three|[123])\b/g,
];

/** "Yang kedua", "nomor 3", "the last one": merujuk ke urutan kartu yang terakhir tampil. */
function rujukUrutan(teks: string, daftar: Unit[] | undefined): Unit[] {
  if (!daftar) return [];
  const temuan: { unit: Unit; di: number }[] = [];
  for (const pola of POLA_URUTAN) {
    for (const cocok of teks.matchAll(pola)) {
      const unit = daftar.at(URUTAN[cocok[1]]);
      if (unit && !temuan.some((item) => item.unit.slug === unit.slug)) temuan.push({ unit, di: cocok.index });
    }
  }
  return temuan.sort((a, b) => a.di - b.di).map((item) => item.unit);
}

/** Hal yang sudah dibicarakan sebelumnya: tipe, perumahan, dan angka KPR terakhir. */
function ingat(turns: Turn[]): Ingatan {
  const ingatan: Ingatan = {};
  for (const turn of turns) {
    const teks = rapi(turn.text);
    const disebut = bacaUnit(teks);
    const kawasan = bacaSemuaEstate(teks);
    if (disebut.length && (turn.role === "user" || disebut.length <= 3)) {
      ingatan.unit = disebut[0];
      ingatan.estate = estateOf(disebut[0]);
    } else if (kawasan.length === 1) {
      ingatan.estate = kawasan[0];
      if (ingatan.unit && ingatan.unit.estate !== kawasan[0].slug) ingatan.unit = undefined;
    }
    if (turn.role !== "user") {
      // Urutan kartu yang terakhir ditampilkan, supaya "yang kedua" bisa dirujuk.
      const kurung = turn.text.match(/\[([^\]]+)\]\s*$/);
      const urut = kurung ? kurung[1].split(";").flatMap((nama) => bacaUnit(rapi(nama)).slice(0, 1)) : disebut;
      if (urut.length >= 2) ingatan.daftar = urut;
      continue;
    }
    const b = baca(teks);
    if (b.dp && b.dp > 0) ingatan.dp = b.dp;
    if (b.tenor) ingatan.tenor = b.tenor;
    if (b.harga && R.kpr.test(teks) && !disebut.length) ingatan.harga = b.harga / 1e6;
    if (disebut.length) ingatan.harga = undefined;
    ingatan.cari = adaSaringan(b) && !disebut.length ? b : undefined;
  }
  return ingatan;
}

export function jawab(turns: Turn[], lang: Lang): Answer {
  const id = lang === "id";
  const t = (teksId: string, teksEn: string) => (id ? teksId : teksEn);
  const teks = rapi(turns.at(-1)?.text ?? "");
  const b = baca(teks);
  const lalu = ingat(turns.slice(0, -1));
  // Urutan hanya dipakai kalau tidak ada tipe yang disebut namanya, kecuali saat membandingkan.
  const dirujuk = rujukUrutan(teks, lalu.daftar).filter((unit) => !b.units.some((lain) => lain.slug === unit.slug));
  const pakaiUrutan = dirujuk.length > 0 && (b.units.length === 0 || R.banding.test(teks));
  if (pakaiUrutan) b.units = [...dirujuk, ...b.units];
  const kata = teks.split(" ").filter(Boolean).length;
  const perBulan = t("per bulan", "a month");

  const saranUmum = id
    ? ["Rumah di bawah Rp 3 M", "Cicilan Tipe Loft berapa?", "Gaji 40 juta bisa beli yang mana?", "Jadwalkan survei"]
    : ["Homes under IDR 3 bn", "Monthly payment for Tipe Loft?", "What can I afford on 40 million a month?", "Book a site visit"];

  const namaUnit = (unit: Unit) => `${unit.name} (${estateOf(unit).name})`;
  const kota = (estate: Estate) => (id ? cities[estate.city].id : cities[estate.city].en);
  const saranUnit = (unit: Unit) => (id ? [`Cicilan ${unit.name} berapa?`, `Stok ${unit.name}`, `Survei ${estateOf(unit).name}`] : [`Monthly payment for ${unit.name}?`, `${unit.name} availability`, `Visit ${estateOf(unit).name}`]);
  const aksiUnit = (unit: Unit): Aksi[] => [
    { kind: "tautan", label: t("Lihat denah dan foto", "See floor plan and photos"), href: `/unit/${unit.slug}` },
    { kind: "kpr", label: t("Hitung KPR", "Run the mortgage"), isi: { unit: unit.slug } },
    { kind: "survei", label: t("Jadwalkan survei", "Book a visit"), isi: { estate: unit.estate, unit: unit.slug } },
  ];

  // Pembuka, identitas, dan status proyek
  if (!teks || R.sapa.test(teks)) {
    return {
      niat: "sapa",
      text: t(
        `Halo, saya ${site.assistant}, asisten ${site.name}. Saya bisa mencarikan rumah sesuai anggaran, menghitung cicilan KPR, mengecek stok kavling, dan menyiapkan jadwal survei. Mau mulai dari mana?`,
        `Hello, I'm ${site.assistant}, ${site.name}'s assistant. I can find homes within a budget, work out mortgage payments, check lot availability, and set up a site visit. Where shall we start?`,
      ),
      hints: saranUmum,
    };
  }
  if (R.konsep.test(teks) && !b.units.length && !b.harga) {
    return {
      niat: "konsep",
      text: t(
        `${site.name} adalah proyek konsep buatan ${site.studio.name}, bukan agen properti sungguhan. Perumahan, harga, stok, dan jadwal di situs ini hanya contoh, jadi tidak ada transaksi yang benar-benar diproses. Semua fiturnya tetap bisa dicoba.`,
        `${site.name} is a concept project by ${site.studio.name}, not a real property agency. The estates, prices, stock, and schedules here are samples, so no transaction is actually processed. Every feature still works for you to try.`,
      ),
      hints: saranUmum.slice(0, 3),
    };
  }
  if (R.siapa.test(teks)) {
    return {
      niat: "sapa",
      text: t(
        `Saya ${site.assistant}, asisten virtual ${site.name}. Saya menjawab dari data perumahan di situs ini dan menghitung angka KPR dengan rumus yang sama seperti simulasinya. Perlu diingat, ${site.name} adalah proyek konsep sehingga datanya contoh.`,
        `I'm ${site.assistant}, ${site.name}'s virtual assistant. I answer from the estate data on this site and run mortgage figures with the same formula as the calculator. Keep in mind ${site.name} is a concept project, so the data is sample data.`,
      ),
      hints: saranUmum,
    };
  }
  if (R.terima.test(teks)) {
    return { niat: "sapa", text: t("Sama-sama. Kalau ada yang ingin dihitung atau dicek lagi, tulis saja.", "You're welcome. If there is anything else to work out or check, just ask."), hints: saranUmum.slice(0, 3) };
  }

  // Dua tipe atau lebih: bandingkan
  const lawan = R.banding.test(teks) && b.units.length === 1 && lalu.unit && lalu.unit.slug !== b.units[0].slug ? [lalu.unit, b.units[0]] : b.units;
  if (lawan.length >= 2) {
    const pilih = lawan.slice(0, 3);
    const [a, z] = [...pilih].sort((x, y) => x.harga - y.harga);
    const baris = (label: string, nilai: (unit: Unit) => string) => ({ label, values: pilih.map(nilai) });
    return {
      niat: "banding",
      text:
        pilih.length === 2
          ? t(
              `Ini perbandingan singkat ${gabung(pilih.map(namaUnit), lang)}. ${a.name} lebih terjangkau ${hargaRingkas(z.harga - a.harga, lang)}.`,
              `Here is a quick comparison of ${gabung(pilih.map(namaUnit), lang)}. ${a.name} is ${hargaRingkas(z.harga - a.harga, lang)} more affordable.`,
            )
          : t(
              `Ini perbandingan singkat ${gabung(pilih.map(namaUnit), lang)}. ${a.name} paling terjangkau, selisih ${hargaRingkas(Math.max(...pilih.map((unit) => unit.harga)) - a.harga, lang)} dari yang termahal.`,
              `Here is a quick comparison of ${gabung(pilih.map(namaUnit), lang)}. ${a.name} is the most affordable, ${hargaRingkas(Math.max(...pilih.map((unit) => unit.harga)) - a.harga, lang)} below the most expensive.`,
            ),
      table: {
        names: pilih.map((unit) => unit.name),
        rows: [
          baris(t("Harga", "Price"), (unit) => hargaRingkas(unit.harga, lang)),
          baris(t("Cicilan mulai", "Payment from"), (unit) => `${rupiahRingkas(cicilanAwal(unit), lang)}${t("/bln", "/mo")}`),
          baris(t("Tanah / bangunan", "Land / building"), (unit) => `${unit.lt} / ${unit.lb} m²`),
          baris(t("Kamar", "Rooms"), (unit) => `${jumlahKamar(unit, lang)}, ${unit.km} ${t("KM", "bath")}`),
          baris(t("Lantai", "Storeys"), (unit) => String(unit.lantai)),
          baris(t("Status", "Status"), (unit) => labelStatus(unit, lang)),
          baris(t("Kavling tersedia", "Lots available"), (unit) => String(stokUnit(unit.slug).tersedia)),
        ],
      },
      actions: [{ kind: "tautan", label: t("Buka perbandingan lengkap", "Open the full comparison"), href: `/bandingkan?u=${pilih.map((unit) => unit.slug).join(",")}` }],
      hints: id ? [`Cicilan ${a.name} berapa?`, `Stok ${z.name}`] : [`Monthly payment for ${a.name}?`, `${z.name} availability`],
    };
  }

  const unit = b.units[0] ?? (b.estate ? undefined : lalu.unit);
  const estate = b.estate ?? (unit ? estateOf(unit) : lalu.estate);
  const soal = cocokFaq(teks);

  // Jadwal survei
  if (R.survei.test(teks) && !R.bookingFee.test(teks) && !R.progres.test(teks)) {
    const jam = `${JAM[0]} ${t("sampai", "to")} ${JAM.at(-1)} WIB`;
    const pembuka = soal?.id === "survei" ? `${id ? soal.a.id : soal.a.en} ` : "";
    return {
      niat: "survei",
      text: estate
        ? pembuka
          ? pembuka + t(`Formulir survei ${estate.name}${unit ? `, ${unit.name}` : ""} sudah saya siapkan, tinggal pilih tanggal dan jamnya.`, `The visit form for ${estate.name}${unit ? `, ${unit.name}` : ""} is ready, just pick a date and time.`)
          : t(
              `Saya siapkan formulir survei untuk ${estate.name}${unit ? `, ${unit.name}` : ""}. Survei gratis, sekitar ${LAMA_MENIT} menit, dengan sesi mulai pukul ${jam}. Tinggal pilih tanggal dan jamnya.`,
              `I've prepared the visit form for ${estate.name}${unit ? `, ${unit.name}` : ""}. Visits are free, take about ${LAMA_MENIT} minutes, and sessions start from ${jam}. Just pick a date and time.`,
            )
        : pembuka + t(`Survei gratis, sekitar ${LAMA_MENIT} menit, dengan sesi mulai pukul ${jam} setiap hari. Mau survei ke perumahan yang mana?`, `Visits are free, take about ${LAMA_MENIT} minutes, and sessions start from ${jam} every day. Which estate would you like to visit?`),
      card: estate
        ? {
            title: t("Rencana survei", "Visit plan"),
            lines: [
              { label: t("Perumahan", "Estate"), value: `${estate.name}, ${kota(estate)}` },
              ...(unit ? [{ label: t("Tipe", "Type"), value: unit.name }] : []),
              { label: t("Sesi mulai", "Sessions start"), value: JAM.join(" · ") },
              { label: t("Biaya", "Cost"), value: t("Gratis", "Free") },
            ],
          }
        : undefined,
      actions: [{ kind: "survei", label: t("Isi formulir survei", "Fill in the visit form"), isi: { estate: estate?.slug, unit: unit?.slug } }],
      hints: estate ? undefined : estates.slice(0, 4).map((item) => t(`Survei ${item.name}`, `Visit ${item.name}`)),
    };
  }

  // Kemampuan beli dari penghasilan
  if (b.gaji) {
    const dp = jepit(b.dp && b.dp > 0 ? b.dp : (lalu.dp ?? kprDefault.dpPersen), BATAS.dpMin, BATAS.dpMax);
    const tenor = b.tenor ?? lalu.tenor ?? kprDefault.tenorTahun;
    const mampu = kemampuan(b.gaji, 0, dp, tenor, kprDefault.bungaFloating);
    const maks = Math.floor(mampu.hargaMaks / 1e6);
    const cocok = units.filter((item) => item.harga <= maks).sort((x, y) => y.harga - x.harga);
    const termurah = [...units].sort((x, y) => x.harga - y.harga)[0];
    return {
      niat: "mampu",
      text: cocok.length
        ? t(
            `Dengan penghasilan ${rupiahRingkas(b.gaji, lang)} ${perBulan}, cicilan yang aman sekitar ${rupiahRingkas(mampu.cicilanMaks, lang)}. Itu cukup untuk rumah sampai kira-kira ${rupiahRingkas(mampu.hargaMaks, lang)}, dan ada ${cocok.length} tipe yang masuk.`,
            `On ${rupiahRingkas(b.gaji, lang)} ${perBulan}, a safe payment is about ${rupiahRingkas(mampu.cicilanMaks, lang)}. That supports a home up to roughly ${rupiahRingkas(mampu.hargaMaks, lang)}, and ${cocok.length} ${cocok.length === 1 ? "type fits" : "types fit"}.`,
          )
        : t(
            `Dengan penghasilan ${rupiahRingkas(b.gaji, lang)} ${perBulan}, harga rumah yang aman sekitar ${rupiahRingkas(mampu.hargaMaks, lang)}. Tipe termurah saat ini ${namaUnit(termurah)} seharga ${hargaRingkas(termurah.harga, lang)}, yang butuh penghasilan sekitar ${rupiahRingkas(simulasi({ harga: jutaKeRupiah(termurah.harga), ...kprDefault }).gajiMinimal, lang)}. Uang muka lebih besar atau tenor lebih panjang bisa membantu.`,
            `On ${rupiahRingkas(b.gaji, lang)} ${perBulan}, a safe home price is about ${rupiahRingkas(mampu.hargaMaks, lang)}. The most affordable type right now is ${namaUnit(termurah)} at ${hargaRingkas(termurah.harga, lang)}, which needs an income of about ${rupiahRingkas(simulasi({ harga: jutaKeRupiah(termurah.harga), ...kprDefault }).gajiMinimal, lang)}. A larger down payment or longer term can help.`,
          ),
      card: {
        title: t("Kemampuan beli", "What you can afford"),
        lines: [
          { label: t("Penghasilan", "Income"), value: `${rupiahRingkas(b.gaji, lang)}${t("/bln", "/mo")}` },
          { label: t("Cicilan aman (sepertiga)", "Safe payment (one third)"), value: `${rupiahRingkas(mampu.cicilanMaks, lang)}${t("/bln", "/mo")}` },
          { label: t("Pinjaman maksimal", "Maximum loan"), value: rupiahRingkas(mampu.pokokMaks, lang) },
          { label: t("Uang muka / tenor", "Down payment / term"), value: `${dp}% · ${tenor} ${t("tahun", "years")}` },
        ],
        total: { label: t("Harga rumah maksimal", "Maximum home price"), value: rupiahRingkas(mampu.hargaMaks, lang) },
        note: t(`Dihitung dengan bunga ${String(kprDefault.bungaFloating)}% supaya tetap aman setelah masa bunga tetap. Asumsi simulasi, bukan penawaran bank.`, `Worked out at ${kprDefault.bungaFloating}% so it stays safe after the fixed period. Simulation assumptions, not a bank offer.`),
      },
      units: cocok.slice(0, 3).map((item) => item.slug),
      actions: [
        { kind: "kpr", label: t("Buka di simulasi KPR", "Open in the calculator"), isi: { penghasilan: Math.round(b.gaji / 1e6), dp, tenor } },
        ...(cocok.length ? [{ kind: "filter" as const, label: t("Tampilkan semua yang masuk", "Show everything that fits"), filter: { ...filterKosong, maks, urut: "harga-turun" as const } }] : []),
      ],
    };
  }

  // KPR
  const soalDp = /minimal|minimum|paling kecil|terendah|lowest|smallest/.test(teks) && /\bdp\b|uang muka|down ?payment/.test(teks);
  const adaAngka = b.dp !== undefined || b.tenor !== undefined || b.harga !== undefined || b.cicilan !== undefined;
  const adaKpr = (R.kpr.test(teks) || b.dp !== undefined || b.cicilan !== undefined || (b.tenor !== undefined && kata <= 8 && Boolean(lalu.unit || lalu.harga))) && !(R.promo.test(teks) && !adaAngka);
  if (adaKpr) {
    if (soal && ["bank", "biaya", "booking"].includes(soal.id) && !adaAngka && !b.units.length) return jawabFaq(soal);

    if (b.cicilan && !b.units.length && !/berapa|how much/.test(teks)) {
      const batas = b.cicilan;
      const masuk = units.filter((item) => cicilanAwal(item) <= batas).sort((x, y) => y.harga - x.harga);
      const termurah = [...units].sort((x, y) => x.harga - y.harga)[0];
      return {
        niat: "cari",
        text: masuk.length
          ? t(
              `Dengan cicilan sampai ${rupiahRingkas(batas, lang)} ${perBulan} (uang muka ${kprDefault.dpPersen}%, tenor ${kprDefault.tenorTahun} tahun), ada ${masuk.length} tipe yang masuk.`,
              `With payments up to ${rupiahRingkas(batas, lang)} ${perBulan} (${kprDefault.dpPersen}% down, ${kprDefault.tenorTahun}-year term), ${masuk.length} ${masuk.length === 1 ? "type fits" : "types fit"}.`,
            )
          : t(
              `Belum ada tipe dengan cicilan ${rupiahRingkas(batas, lang)} ${perBulan}. Yang paling ringan ${namaUnit(termurah)}, mulai ${rupiahRingkas(cicilanAwal(termurah), lang)} ${perBulan}.`,
              `No type comes in at ${rupiahRingkas(batas, lang)} ${perBulan} yet. The lightest is ${namaUnit(termurah)}, from ${rupiahRingkas(cicilanAwal(termurah), lang)} ${perBulan}.`,
            ),
        units: (masuk.length ? masuk : [termurah]).slice(0, 3).map((item) => item.slug),
        actions: [{ kind: "kpr", label: t("Buka simulasi KPR", "Open the calculator"), isi: { unit: (masuk[0] ?? termurah).slug } }],
      };
    }

    const hargaJuta = b.units[0]?.harga ?? (b.harga ? b.harga / 1e6 : undefined) ?? unit?.harga ?? lalu.harga;
    const tipe = b.units[0] ?? (b.harga ? undefined : unit);
    if (R.bunga.test(teks) && !adaAngka && !/cicil|angsur|installment|instalment|payment/.test(teks)) {
      return {
        niat: "kpr",
        text: t(
          `Simulasi di situs ini memakai bunga tetap ${String(kprDefault.bungaFix).replace(".", ",")}% selama ${kprDefault.tahunFix} tahun pertama, lalu asumsi bunga mengambang ${kprDefault.bungaFloating}% untuk sisa tenor. Angka pastinya mengikuti penawaran bank saat pengajuan, dan keduanya bisa diubah di simulasi.`,
          `The calculator uses a fixed ${kprDefault.bungaFix}% for the first ${kprDefault.tahunFix} years, then assumes a floating ${kprDefault.bungaFloating}% for the rest of the term. Actual rates follow the bank's offer when you apply, and both can be changed in the calculator.`,
        ),
        actions: [{ kind: "kpr", label: t("Buka simulasi KPR", "Open the calculator"), isi: tipe ? { unit: tipe.slug } : {} }],
        hints: tipe ? saranUnit(tipe).slice(0, 2) : saranUmum.slice(1, 3),
      };
    }

    if (hargaJuta) {
      const dpMentah = b.dp === undefined ? (soalDp ? BATAS.dpMin : (lalu.dp ?? kprDefault.dpPersen)) : b.dp > 0 ? b.dp : (-b.dp / jutaKeRupiah(hargaJuta)) * 100;
      const input = rapikan({ harga: jutaKeRupiah(hargaJuta), ...kprDefault, dpPersen: dpMentah, tenorTahun: b.tenor ?? lalu.tenor ?? kprDefault.tenorTahun });
      const hasil = simulasi(input);
      const dp = String(Math.round(input.dpPersen * 10) / 10).replace(".", id ? "," : ".");
      const dpLain = Math.round(input.dpPersen) === 30 ? 20 : 30;
      const tenorLain = input.tenorTahun === 20 ? 10 : 20;
      const subjek = tipe ? namaUnit(tipe) : t(`rumah seharga ${hargaRingkas(hargaJuta, lang)}`, `a home priced at ${hargaRingkas(hargaJuta, lang)}`);
      return {
        niat: "kpr",
        text:
          (soalDp ? t(`Simulasi menerima uang muka mulai ${BATAS.dpMin}%. `, `The calculator accepts down payments from ${BATAS.dpMin}%. `) : "") +
          t(
            `Perkiraan cicilan ${subjek} dengan uang muka ${dp}% dan tenor ${input.tenorTahun} tahun: ${rupiahPenuh(hasil.cicilanFix, lang)} ${perBulan} selama ${input.tahunFix} tahun pertama.`,
            `Estimated payment for ${subjek} with ${dp}% down over ${input.tenorTahun} years: ${rupiahPenuh(hasil.cicilanFix, lang)} ${perBulan} for the first ${input.tahunFix} ${input.tahunFix === 1 ? "year" : "years"}.`,
          ),
        card: {
          title: tipe ? t(`Simulasi KPR · ${tipe.name}`, `Mortgage · ${tipe.name}`) : t("Simulasi KPR", "Mortgage estimate"),
          lines: [
            { label: t("Harga rumah", "Home price"), value: hargaRingkas(hargaJuta, lang) },
            { label: t(`Uang muka ${dp}%`, `Down payment ${dp}%`), value: rupiahRingkas(hasil.dp, lang) },
            { label: t("Pinjaman", "Loan"), value: rupiahRingkas(hasil.pokok, lang) },
            { label: t(`Setelah tahun ke-${input.tahunFix} (asumsi ${input.bungaFloating}%)`, `After year ${input.tahunFix} (assumed ${input.bungaFloating}%)`), value: `${rupiahRingkas(hasil.cicilanFloating, lang)}${t("/bln", "/mo")}` },
            { label: t("Penghasilan minimal", "Minimum income"), value: `${rupiahRingkas(hasil.gajiMinimal, lang)}${t("/bln", "/mo")}` },
          ],
          total: { label: t(`Cicilan ${input.tahunFix} tahun pertama`, `Payment, first ${input.tahunFix} years`), value: `${rupiahPenuh(hasil.cicilanFix, lang)}${t("/bln", "/mo")}` },
          note: t(`Bunga tetap ${String(input.bungaFix).replace(".", ",")}% di awal. Asumsi simulasi, bukan penawaran bank.`, `Fixed ${input.bungaFix}% at the start. Simulation assumptions, not a bank offer.`),
        },
        actions: [
          { kind: "kpr", label: t("Buka di simulasi KPR", "Open in the calculator"), isi: { ...(tipe ? { unit: tipe.slug } : { harga: Math.round(hargaJuta) }), dp: Math.round(input.dpPersen), tenor: input.tenorTahun } },
          ...(tipe ? [{ kind: "survei" as const, label: t("Jadwalkan survei", "Book a visit"), isi: { estate: tipe.estate, unit: tipe.slug } }] : []),
        ],
        hints: id
          ? [`Kalau uang muka ${dpLain}%?`, `Tenor ${tenorLain} tahun`, ...(tipe ? [`Stok ${tipe.name}`] : [])]
          : [`What about ${dpLain}% down?`, `${tenorLain}-year term`, ...(tipe ? [`${tipe.name} availability`] : [])],
      };
    }

    if (estate) {
      const daftar = unitsOf(estate.slug);
      return {
        niat: "kpr",
        text: t(
          `Cicilan di ${estate.name} mulai ${rupiahRingkas(Math.min(...daftar.map(cicilanAwal)), lang)} ${perBulan} dengan uang muka ${kprDefault.dpPersen}% dan tenor ${kprDefault.tenorTahun} tahun. Pilih tipenya untuk rincian lengkap.`,
          `Payments at ${estate.name} start from ${rupiahRingkas(Math.min(...daftar.map(cicilanAwal)), lang)} ${perBulan} with ${kprDefault.dpPersen}% down over ${kprDefault.tenorTahun} years. Pick a type for the full breakdown.`,
        ),
        units: daftar.slice(0, 3).map((item) => item.slug),
        hints: daftar.slice(0, 3).map((item) => t(`Cicilan ${item.name} berapa?`, `Monthly payment for ${item.name}?`)),
      };
    }

    return {
      niat: "kpr",
      text: t(
        `Saya bisa hitungkan cicilannya. Sebutkan tipe rumah atau harganya, misalnya "cicilan Tipe Loft dengan uang muka 30%". Bawaannya uang muka ${kprDefault.dpPersen}%, tenor ${kprDefault.tenorTahun} tahun, dan bunga tetap ${String(kprDefault.bungaFix).replace(".", ",")}% selama ${kprDefault.tahunFix} tahun.`,
        `I can work out the payment. Tell me the home type or price, for example "payment for Tipe Loft with 30% down". Defaults are ${kprDefault.dpPersen}% down, a ${kprDefault.tenorTahun}-year term, and a fixed ${kprDefault.bungaFix}% for ${kprDefault.tahunFix} years.`,
      ),
      actions: [{ kind: "kpr", label: t("Buka simulasi KPR", "Open the calculator"), isi: {} }],
      hints: id ? ["Cicilan Tipe Loft berapa?", "KPR rumah 3 M, uang muka 30%", "Gaji 40 juta bisa beli yang mana?"] : ["Monthly payment for Tipe Loft?", "Mortgage on a 3 bn home, 30% down", "What can I afford on 40 million a month?"],
    };
  }

  function jawabFaq(item: Faq): Answer {
    return {
      niat: "faq",
      text: id ? item.a.id : item.a.en,
      actions: [{ kind: "tautan", label: t("Lihat semua tanya jawab", "See all questions"), href: "/#faq" }],
      hints: saranUmum.slice(0, 3),
    };
  }

  // Tanya jawab umum
  const sedangCari = adaSaringan(b) || Boolean(b.estate) || b.units.length > 0 || (R.cari.test(teks) && R.rumah.test(teks));
  if (soal && (R.definisi.test(teks) || !(soal.id === "indent" && sedangCari))) return jawabFaq(soal);

  // Kontak
  if (R.kontak.test(teks) && !R.stok.test(teks) && !pakaiUrutan) {
    return {
      niat: "kontak",
      text: t(
        `Karena ${site.name} masih proyek konsep, belum ada nomor WhatsApp atau telepon yang aktif. Di situs sungguhan, tombol WhatsApp langsung terhubung ke agen. Untuk mencoba alurnya, isi formulir survei dan pesannya akan disiapkan otomatis. Jam layanan contoh: ${site.contact.hours.id.charAt(0).toLowerCase()}${site.contact.hours.id.slice(1)}.`,
        `Because ${site.name} is still a concept project, there is no live WhatsApp or phone number. On a real site, the WhatsApp button connects straight to an agent. To try the flow, fill in the visit form and the message is prepared for you. Sample service hours: ${site.contact.hours.en.charAt(0).toLowerCase()}${site.contact.hours.en.slice(1)}.`,
      ),
      actions: [{ kind: "survei", label: t("Isi formulir survei", "Fill in the visit form"), isi: { estate: estate?.slug, unit: unit?.slug } }],
    };
  }

  const rinciEstate = (kawasan: Estate): Answer | null => {
    const tautan: Aksi = { kind: "tautan", label: t(`Buka halaman ${kawasan.name}`, `Open the ${kawasan.name} page`), href: `/perumahan/${kawasan.slug}` };
    const saran = id ? [`Tipe di ${kawasan.name}`, `Akses ${kawasan.name}`, `Survei ${kawasan.name}`] : [`Types at ${kawasan.name}`, `Getting to ${kawasan.name}`, `Visit ${kawasan.name}`];
    if (R.promo.test(teks)) {
      return { niat: "promo", text: t(`Promo ${kawasan.name} bulan ini: ${kawasan.promo.id}`, `This month's offer at ${kawasan.name}: ${kawasan.promo.en}`), actions: [tautan, { kind: "survei", label: t("Jadwalkan survei", "Book a visit"), isi: { estate: kawasan.slug } }], hints: saran };
    }
    if (R.progres.test(teks)) {
      return {
        niat: "estate",
        text: t(`Progres pembangunan ${kawasan.name} saat ini:`, `Construction progress at ${kawasan.name} right now:`),
        card: { title: t("Progres pembangunan", "Construction progress"), lines: kawasan.progress.map((item) => ({ label: id ? item.label.id : item.label.en, value: `${item.persen}%` })) },
        actions: [tautan],
        hints: saran,
      };
    }
    if (R.akses.test(teks)) {
      return {
        niat: "estate",
        text: t(`${kawasan.name} berada di ${kawasan.area.id}. Waktu tempuh dengan mobil di luar jam sibuk:`, `${kawasan.name} is in ${kawasan.area.en}. Drive times outside rush hour:`),
        card: { title: t("Akses", "Getting around"), lines: kawasan.access.map((item) => ({ label: id ? item.label.id : item.label.en, value: `${item.menit} ${t("menit", "min")} · ${String(item.km).replace(".", id ? "," : ".")} km` })) },
        actions: [tautan, { kind: "survei", label: t("Jadwalkan survei", "Book a visit"), isi: { estate: kawasan.slug } }],
        hints: saran,
      };
    }
    if (R.fasilitas.test(teks)) {
      return {
        niat: "estate",
        text: t(
          `${kawasan.name} punya ${kawasan.facilities.length} fasilitas di dalam gerbang: ${gabung(kawasan.facilities.map((kunci) => facilities[kunci].name.id.toLowerCase()), lang)}.`,
          `${kawasan.name} has ${kawasan.facilities.length} amenities inside the gate: ${gabung(kawasan.facilities.map((kunci) => facilities[kunci].name.en.toLowerCase()), lang)}.`,
        ),
        actions: [tautan],
        hints: saran,
      };
    }
    return null;
  };

  // Pertanyaan khusus tentang perumahan yang disebut di pesan ini
  if (b.estate || b.units.length) {
    const khusus = estate && !(b.units.length && R.rinci.test(teks)) ? rinciEstate(estate) : null;
    if (khusus && !(R.stok.test(teks) && !R.fasilitas.test(teks))) return khusus;
  }

  // Lanjutan singkat tentang perumahan yang sedang dibicarakan, misalnya "promonya?"
  if (!b.estate && !b.units.length && estate && kata <= 7 && !adaSaringan(b) && !R.stok.test(teks)) {
    const khusus = rinciEstate(estate);
    if (khusus) return khusus;
  }

  // Stok kavling
  const cariBaru = adaSaringan(b) && !b.estate && !b.units.length;
  if (R.stok.test(teks) && !(R.fasilitas.test(teks) && estate) && !cariBaru) {
    if (unit) {
      const stok = stokUnit(unit.slug);
      const lot = lotTermurah(unit.slug);
      return {
        niat: "stok",
        text:
          t(`${namaUnit(unit)}: ${stok.tersedia} dari ${stok.total} kavling masih tersedia, ${stok.dipesan} dipesan, dan ${stok.terjual} terjual.`, `${namaUnit(unit)}: ${stok.tersedia} of ${stok.total} lots are still available, ${stok.dipesan} reserved, and ${stok.terjual} sold.`) +
          (lot ? t(` Kavling tersedia termurah ${lot.id} seharga ${hargaRingkas(lot.harga, lang)}.`, ` The lowest-priced available lot is ${lot.id} at ${hargaRingkas(lot.harga, lang)}.`) : ""),
        units: [unit.slug],
        actions: [
          { kind: "tautan", label: t("Lihat di site plan", "See it on the site plan"), href: `/perumahan/${unit.estate}#siteplan` },
          { kind: "survei", label: t("Jadwalkan survei", "Book a visit"), isi: { estate: unit.estate, unit: unit.slug } },
        ],
        hints: saranUnit(unit).slice(0, 1),
      };
    }
    if (estate) {
      const stok = stokEstate(estate.slug);
      return {
        niat: "stok",
        text: t(`Di cluster ${estate.name} yang sedang dipasarkan, ${stok.tersedia} dari ${stok.total} kavling masih tersedia.`, `In the ${estate.name} cluster on sale, ${stok.tersedia} of ${stok.total} lots are still available.`),
        card: { title: t("Kavling tersedia per tipe", "Available lots by type"), lines: unitsOf(estate.slug).map((item) => ({ label: item.name, value: `${stokUnit(item.slug).tersedia} / ${stokUnit(item.slug).total}` })) },
        actions: [{ kind: "tautan", label: t("Lihat di site plan", "See it on the site plan"), href: `/perumahan/${estate.slug}#siteplan` }],
      };
    }
    if (!adaSaringan(b)) {
      return {
        niat: "stok",
        text: t("Ini jumlah kavling yang masih tersedia di tiap perumahan. Sebutkan perumahan atau tipenya untuk rincian.", "Here is how many lots are still available at each estate. Name an estate or type for the details."),
        card: { title: t("Kavling tersedia", "Available lots"), lines: estates.map((item) => ({ label: item.name, value: `${stokEstate(item.slug).tersedia} / ${stokEstate(item.slug).total}` })) },
        hints: estates.slice(0, 3).map((item) => t(`Stok ${item.name}`, `${item.name} availability`)),
      };
    }
  }

  // Satu tipe unit
  if (b.units.length) {
    const tipe = b.units[0];
    const kawasan = estateOf(tipe);
    return {
      niat: "unit",
      text: t(
        `${tipe.name} di ${kawasan.name}, ${kawasan.area.id}: ${tipe.ringkas.id} Harganya ${hargaRingkas(tipe.harga, lang)} dengan cicilan mulai ${rupiahRingkas(cicilanAwal(tipe), lang)} ${perBulan}.`,
        `${tipe.name} at ${kawasan.name}, ${kawasan.area.en}: ${tipe.ringkas.en} It is priced at ${hargaRingkas(tipe.harga, lang)} with payments from ${rupiahRingkas(cicilanAwal(tipe), lang)} ${perBulan}.`,
      ),
      units: [tipe.slug],
      actions: aksiUnit(tipe),
      hints: saranUnit(tipe),
    };
  }

  const ringkasEstate = (kawasan: Estate): Answer => {
    const daftar = unitsOf(kawasan.slug);
    return {
      niat: "estate",
      text: t(
        `${kawasan.name} di ${kawasan.area.id}: ${kawasan.tagline.id} Ada ${daftar.length} tipe mulai ${hargaRingkas(hargaMulai(kawasan.slug), lang)}, dan ${stokEstate(kawasan.slug).tersedia} kavling masih tersedia.`,
        `${kawasan.name} in ${kawasan.area.en}: ${kawasan.tagline.en} There are ${daftar.length} types from ${hargaRingkas(hargaMulai(kawasan.slug), lang)}, and ${stokEstate(kawasan.slug).tersedia} lots are still available.`,
      ),
      units: daftar.slice(0, 3).map((item) => item.slug),
      actions: [
        { kind: "tautan", label: t(`Buka halaman ${kawasan.name}`, `Open the ${kawasan.name} page`), href: `/perumahan/${kawasan.slug}` },
        { kind: "survei", label: t("Jadwalkan survei", "Book a visit"), isi: { estate: kawasan.slug } },
      ],
      hints: id ? [`Fasilitas ${kawasan.name}`, `Akses ${kawasan.name}`, `Promo ${kawasan.name}`] : [`${kawasan.name} amenities`, `Getting to ${kawasan.name}`, `${kawasan.name} offers`],
    };
  };

  // Satu perumahan
  if (b.estate && !adaSaringan({ ...b, kota: undefined, kolam: false })) return ringkasEstate(b.estate);

  // Promo dan daftar perumahan
  if (R.promo.test(teks) && !adaSaringan(b)) {
    return {
      niat: "promo",
      text: t("Ini promo yang sedang berjalan di tiap perumahan:", "These are the current offers at each estate:"),
      card: { title: t("Promo bulan ini", "This month's offers"), lines: estates.map((item) => ({ label: item.name, value: id ? item.promo.id : item.promo.en })) },
      hints: estates.slice(0, 3).map((item) => t(`Tipe di ${item.name}`, `Types at ${item.name}`)),
    };
  }
  if (R.daftar.test(teks) && !adaSaringan(b)) {
    return {
      niat: "daftar",
      text: t(`${site.name} memasarkan ${estates.length} perumahan di ${new Set(estates.map((item) => item.city)).size} kota:`, `${site.name} markets ${estates.length} estates across ${new Set(estates.map((item) => item.city)).size} cities:`),
      card: { title: t("Perumahan", "Estates"), lines: estates.map((item) => ({ label: `${item.name} · ${id ? item.area.id : item.area.en}`, value: `${t("mulai", "from")} ${hargaRingkas(hargaMulai(item.slug), lang)}` })) },
      actions: [{ kind: "tautan", label: t("Lihat semua perumahan", "See all estates"), href: "/#perumahan" }],
      hints: estates.slice(0, 3).map((item) => t(`Tipe di ${item.name}`, `Types at ${item.name}`)),
    };
  }

  // Pencarian
  const lanjutan = Boolean(lalu.cari) && (kata <= 6 || /^(?:yang|kalau|kalo|gimana kalau|how about|what about|dan|and|terus|lalu)\b/.test(teks));
  if (adaSaringan(b)) {
    const baru = Object.fromEntries(Object.entries(b).filter(([, nilai]) => nilai !== undefined && nilai !== false && !(Array.isArray(nilai) && !nilai.length)));
    const s: Bacaan = lanjutan && lalu.cari ? ({ ...lalu.cari, ...baru } as Bacaan) : b;
    const sambung = /^(?:yang|kalau|kalo|gimana kalau|how about|what about|dan|and|terus|lalu|ada yang)\b/.test(teks);
    const kawasan = b.estate ?? (lanjutan ? lalu.cari?.estate : undefined) ?? (sambung && !b.kota ? lalu.estate : undefined);
    const maks = s.harga ? Math.floor(s.harga / 1e6) : 0;
    const min = s.hargaMin ? s.hargaMin / 1e6 : 0;
    const filter: Filter = { ...filterKosong, kota: kawasan ? "" : (s.kota ?? ""), estate: kawasan?.slug ?? "", maks, kt: s.kt ?? 0, status: s.status ?? "", lantai: s.lantai ?? 0, kolam: s.kolam, urut: s.urut ?? (maks || min ? "harga-turun" : "harga-naik") };
    const hasil = cari(filter).filter((item) => item.harga >= min);

    const syarat = [
      kawasan ? t(`di ${kawasan.name}`, `at ${kawasan.name}`) : s.kota ? t(`di ${cities[s.kota].id}`, `in ${cities[s.kota].en}`) : "",
      maks ? t(`sampai ${hargaRingkas(maks, lang)}`, `up to ${hargaRingkas(maks, lang)}`) : "",
      min ? t(`mulai ${hargaRingkas(min, lang)}`, `from ${hargaRingkas(min, lang)}`) : "",
      s.kt ? t(`minimal ${s.kt} kamar tidur`, `with at least ${s.kt} bedrooms`) : "",
      s.lantai ? t(`${s.lantai} lantai`, s.lantai === 1 ? "single-storey" : `${s.lantai}-storey`) : "",
      s.kolam ? t("dengan kolam pribadi", "with a private pool") : "",
      s.status ? t(s.status === "siap-huni" ? "siap huni" : "indent", s.status === "siap-huni" ? "ready to move in" : "built to order") : "",
    ].filter(Boolean);
    const sebut = syarat.length ? ` ${syarat.join(", ")}` : "";

    if (hasil.length) {
      const urutan = filter.urut === "harga-turun" && maks && !min ? t("Ini yang paling mendekati anggaran:", "These come closest to the budget:") : filter.urut === "harga-turun" ? t("Ini dari yang paling premium:", "Starting with the most premium:") : filter.urut === "luas" ? t("Ini dari yang tanahnya paling luas:", "Starting with the largest plots:") : t("Ini dari yang paling terjangkau:", "Starting with the most affordable:");
      return {
        niat: "cari",
        text: hasil.length === 1 ? t(`Ada 1 tipe${sebut}: ${namaUnit(hasil[0])}, ${hargaRingkas(hasil[0].harga, lang)}.`, `There is 1 type${sebut}: ${namaUnit(hasil[0])}, ${hargaRingkas(hasil[0].harga, lang)}.`) : t(`Ada ${hasil.length} tipe${sebut}. ${hasil.length > 3 ? urutan : "Ini pilihannya:"}`, `There are ${hasil.length} types${sebut}. ${hasil.length > 3 ? urutan : "Here they are:"}`),
        units: hasil.slice(0, 3).map((item) => item.slug),
        actions: [{ kind: "filter", label: hasil.length > 3 ? t(`Tampilkan ${hasil.length} tipe di pencarian`, `Show all ${hasil.length} in search`) : t("Tampilkan di pencarian", "Show in search"), filter }],
        hints: id ? [`Cicilan ${hasil[0].name} berapa?`, ...(s.kolam ? [] : ["Yang ada kolam pribadi"]), ...(s.status ? [] : ["Yang siap huni"])] : [`Monthly payment for ${hasil[0].name}?`, ...(s.kolam ? [] : ["With a private pool"]), ...(s.status ? [] : ["Ready to move in"])],
      };
    }

    // Tidak ada yang cocok: longgarkan syarat satu per satu sampai ada hasil.
    const longgar: Partial<Filter>[] = [{ maks: 0 }, { status: "" }, { lantai: 0 }, { kolam: false }, { kt: 0 }, { kota: "", estate: "" }];
    let coba = { ...filter };
    let dekat: Unit[] = [];
    for (const lepas of longgar) {
      coba = { ...coba, ...lepas };
      dekat = cari({ ...coba, urut: "harga-naik" });
      if (dekat.length) break;
    }
    const pas = maks ? [...dekat].sort((x, y) => Math.abs(x.harga - maks) - Math.abs(y.harga - maks)) : dekat;
    return {
      niat: "cari",
      text: t(
        `Belum ada tipe${sebut}. Yang paling mendekati ${namaUnit(pas[0])} seharga ${hargaRingkas(pas[0].harga, lang)}.`,
        `Nothing matches${sebut} yet. The closest is ${namaUnit(pas[0])} at ${hargaRingkas(pas[0].harga, lang)}.`,
      ),
      units: pas.slice(0, 3).map((item) => item.slug),
      actions: [{ kind: "filter", label: t("Buka pencarian unit", "Open unit search"), filter: { ...coba, urut: "harga-naik" } }],
      hints: id ? [`Cicilan ${pas[0].name} berapa?`, "Rumah termurah"] : [`Monthly payment for ${pas[0].name}?`, "Cheapest home"],
    };
  }

  // Lanjutan tanpa menyebut subjek
  if (estate) {
    const khusus = rinciEstate(estate);
    if (khusus) return khusus;
  }
  if (lalu.unit && R.rinci.test(teks) && kata <= 8) {
    const tipe = lalu.unit;
    return {
      niat: "unit",
      text: t(
        `${namaUnit(tipe)}: ${hargaRingkas(tipe.harga, lang)}, ${jumlahKamar(tipe, lang)}, ${tipe.km} kamar mandi, tanah ${tipe.lt} m², bangunan ${tipe.lb} m², ${tipe.lantai} lantai, ${labelStatus(tipe, lang).toLowerCase()}.`,
        `${namaUnit(tipe)}: ${hargaRingkas(tipe.harga, lang)}, ${jumlahKamar(tipe, lang)}, ${tipe.km} bathrooms, ${tipe.lt} m² land, ${tipe.lb} m² building, ${tipe.lantai} ${tipe.lantai === 1 ? "storey" : "storeys"}, ${labelStatus(tipe, lang).toLowerCase()}.`,
      ),
      units: [tipe.slug],
      actions: aksiUnit(tipe),
      hints: saranUnit(tipe),
    };
  }
  if (R.cari.test(teks) && R.rumah.test(teks)) {
    const pilihan = [...units].sort((x, y) => x.harga - y.harga);
    return {
      niat: "cari",
      text: t(
        `Ada ${units.length} tipe di ${estates.length} perumahan, dari ${hargaRingkas(pilihan[0].harga, lang)} sampai ${hargaRingkas(pilihan.at(-1)!.harga, lang)}. Supaya pas, sebutkan anggaran, kota, atau jumlah kamar yang dicari.`,
        `There are ${units.length} types across ${estates.length} estates, from ${hargaRingkas(pilihan[0].harga, lang)} to ${hargaRingkas(pilihan.at(-1)!.harga, lang)}. To narrow it down, tell me your budget, city, or number of bedrooms.`,
      ),
      units: [pilihan[0].slug, pilihan[Math.floor(pilihan.length / 2)].slug, pilihan.at(-1)!.slug],
      actions: [{ kind: "filter", label: t("Buka pencarian unit", "Open unit search"), filter: filterKosong }],
      hints: saranUmum.slice(0, 3),
    };
  }
  if (R.fasilitas.test(teks) || R.akses.test(teks) || R.progres.test(teks)) {
    return {
      niat: "lain",
      text: t("Untuk perumahan yang mana? Tiap kawasan punya fasilitas, akses, dan progres yang berbeda.", "For which estate? Each one has different amenities, access, and progress."),
      hints: estates.slice(0, 4).map((item) => (R.fasilitas.test(teks) ? t(`Fasilitas ${item.name}`, `${item.name} amenities`) : R.progres.test(teks) ? t(`Progres ${item.name}`, `${item.name} progress`) : t(`Akses ${item.name}`, `Getting to ${item.name}`))),
    };
  }

  return {
    niat: "lain",
    text: t(
      "Saya belum punya jawaban pasti untuk itu. Yang bisa saya bantu: mencari rumah sesuai anggaran, menghitung cicilan KPR, mengecek stok kavling, membandingkan tipe, dan menyiapkan jadwal survei.",
      "I don't have a definite answer for that yet. What I can help with: finding homes within a budget, working out mortgage payments, checking lot availability, comparing types, and setting up a visit.",
    ),
    hints: saranUmum,
  };
}
