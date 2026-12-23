import { estates, facilities } from "../../content/estates.ts";
import { faq } from "../../content/faq.ts";
import { kprDefault, site } from "../../content/site.ts";
import { units, unitsOf } from "../../content/units.ts";
import { angka, hargaRingkas, rupiahRingkas } from "../format.ts";
import { BATAS } from "../kpr.ts";
import { cicilanAwal, estateOf, hargaMulai, jumlahKamar, labelStatus } from "../ringkas.ts";
import { stokEstate, stokUnit } from "../siteplan.ts";
import { HARI_MAJU, JAM, LAMA_MENIT } from "../survei.ts";
import type { Lang } from "../types.ts";
import type { Answer } from "./mesin.ts";

/** Semua fakta yang boleh disebut asisten, ditulis ulang dari berkas data setiap kali diminta. */
export function fakta(lang: Lang): string {
  const id = lang === "id";
  const t = (teksId: string, teksEn: string) => (id ? teksId : teksEn);
  const kawasan = estates.map((estate) => {
    const stok = stokEstate(estate.slug);
    return [
      `- ${estate.name} | ${id ? estate.area.id : estate.area.en} | ${t("mulai", "from")} ${hargaRingkas(hargaMulai(estate.slug), lang)} | ${t("tipe", "types")}: ${unitsOf(estate.slug).map((unit) => unit.name).join(", ")}`,
      `  ${t("kavling tersedia", "lots available")}: ${stok.tersedia}/${stok.total} | ${t("pengembang", "developer")}: ${estate.developer} | ${angka(estate.luasHa, lang, 1)} ha, ${estate.totalUnit} ${t("rumah", "homes")}`,
      `  ${t("fasilitas", "amenities")}: ${estate.facilities.map((kunci) => (id ? facilities[kunci].name.id : facilities[kunci].name.en)).join(", ")}`,
      `  ${t("akses", "access")}: ${estate.access.map((item) => `${id ? item.label.id : item.label.en} ${item.menit} ${t("menit", "min")}`).join("; ")}`,
      `  ${t("promo", "offer")}: ${id ? estate.promo.id : estate.promo.en}`,
    ].join("\n");
  });
  const tipe = units.map((unit) => {
    const stok = stokUnit(unit.slug);
    return `- ${unit.name} (${estateOf(unit).name}): ${hargaRingkas(unit.harga, lang)}; ${jumlahKamar(unit, lang)}, ${unit.km} ${t("KM", "bath")}; ${t("tanah", "land")} ${unit.lt} m², ${t("bangunan", "building")} ${unit.lb} m²; ${unit.lantai} ${t("lantai", "storey")}; ${labelStatus(unit, lang)}; ${t("kolam pribadi", "private pool")}: ${unit.kolam ? t("ya", "yes") : t("tidak", "no")}; ${t("cicilan mulai", "payment from")} ${rupiahRingkas(cicilanAwal(unit), lang)}; ${t("tersedia", "available")} ${stok.tersedia}/${stok.total}`;
  });
  return [
    t("PERUMAHAN", "ESTATES"),
    ...kawasan,
    "",
    t("TIPE RUMAH (harga sudah termasuk PPN)", "HOME TYPES (prices include VAT)"),
    ...tipe,
    "",
    t(
      `KPR (asumsi simulasi, bukan penawaran bank): uang muka ${kprDefault.dpPersen}%, tenor ${kprDefault.tenorTahun} tahun, bunga tetap ${kprDefault.bungaFix}% selama ${kprDefault.tahunFix} tahun lalu mengambang ${kprDefault.bungaFloating}%. Uang muka ${BATAS.dpMin}% sampai ${BATAS.dpMax}%, tenor ${BATAS.tenorMin} sampai ${BATAS.tenorMax} tahun. Cicilan yang aman paling banyak sepertiga penghasilan.`,
      `MORTGAGE (simulation assumptions, not a bank offer): ${kprDefault.dpPersen}% down, ${kprDefault.tenorTahun}-year term, fixed ${kprDefault.bungaFix}% for ${kprDefault.tahunFix} years then floating ${kprDefault.bungaFloating}%. Down payment ${BATAS.dpMin}% to ${BATAS.dpMax}%, term ${BATAS.tenorMin} to ${BATAS.tenorMax} years. A safe payment is at most one third of income.`,
    ),
    t(
      `SURVEI: gratis, sekitar ${LAMA_MENIT} menit, setiap hari, sesi mulai ${JAM.join(", ")} WIB, bisa dipesan mulai besok sampai ${HARI_MAJU} hari ke depan lewat formulir di situs.`,
      `SITE VISITS: free, about ${LAMA_MENIT} minutes, every day, sessions start at ${JAM.join(", ")} WIB, bookable from tomorrow up to ${HARI_MAJU} days ahead through the form on the site.`,
    ),
    "",
    t("KEBIJAKAN (contoh)", "POLICIES (samples)"),
    ...faq.map((item) => `- ${id ? item.q.id : item.q.en} ${id ? item.a.id : item.a.en}`),
  ].join("\n");
}

/** Isi kartu sebuah jawaban dalam bentuk teks, untuk model dan untuk pemeriksaan angka. */
export function isiKartu(answer: Answer, lang: Lang): string {
  const baris: string[] = [];
  for (const slug of answer.units ?? []) {
    const unit = units.find((item) => item.slug === slug);
    if (unit) baris.push(`${unit.name} (${estateOf(unit).name}): ${hargaRingkas(unit.harga, lang)}, ${jumlahKamar(unit, lang)}, ${rupiahRingkas(cicilanAwal(unit), lang)}, ${labelStatus(unit, lang)}`);
  }
  if (answer.card) {
    baris.push(`${answer.card.title}: ${answer.card.lines.map((item) => `${item.label} ${item.value}`).join("; ")}`);
    if (answer.card.total) baris.push(`${answer.card.total.label} ${answer.card.total.value}`);
    if (answer.card.note) baris.push(answer.card.note);
  }
  if (answer.table) baris.push(`${answer.table.names.join(" / ")}: ${answer.table.rows.map((row) => `${row.label} ${row.values.join(" / ")}`).join("; ")}`);
  return baris.join("\n");
}

/** Petunjuk untuk model bahasa: peran, aturan, fakta, dan draf jawaban dari mesin. */
export function petunjuk(answer: Answer, lang: Lang): string {
  const kartu = isiKartu(answer, lang);
  const tombol = (answer.actions ?? []).map((item) => item.label).join(", ");
  return [
    `Kamu ${site.assistant}, asisten virtual ${site.name}, agen properti perumahan. ${site.name} adalah PROYEK KONSEP buatan ${site.studio.name}: bukan perusahaan sungguhan dan semua datanya contoh. Kalau ditanya, katakan itu dengan jujur.`,
    "",
    "ATURAN",
    `- Balas dalam ${lang === "id" ? 'bahasa Indonesia yang rapi dan hangat, dengan sapaan "Anda"' : "clear, warm English"}. Satu sampai tiga kalimat, tanpa markdown, tanpa daftar bernomor.`,
    "- Pakai hanya DATA dan DRAF di bawah. Jangan mengarang harga, cicilan, stok, fasilitas, jarak, promo, nomor telepon, atau nama bank. Angka harus sama persis dengan DATA atau DRAF, termasuk cara penulisannya.",
    "- Jangan menjanjikan persetujuan KPR, kenaikan harga, atau keuntungan investasi. Jangan memberi nasihat hukum atau pajak di luar DATA.",
    "- Kartu dan tombol tampil otomatis di bawah balasanmu. Jangan menyalin isinya satu per satu: kalau ada kartu, cukup satu atau dua kalimat pengantar yang menyebut hal terpenting. Jangan menyebut kartu atau tombol yang tidak ada di daftar.",
    "- Kalau pertanyaannya di luar perumahan dan layanan ini, atau datanya tidak ada, katakan terus terang lalu tawarkan bantuan yang tersedia: mencari rumah, menghitung KPR, mengecek stok, membandingkan tipe, menjadwalkan survei.",
    "",
    "DATA",
    fakta(lang),
    "",
    answer.niat === "lain"
      ? "DRAF: mesin tidak punya jawaban siap untuk pesan terakhir. Jawab dari DATA kalau ada. Kalau tidak ada, katakan belum punya datanya."
      : `DRAF (jenis: ${answer.niat}). Tulis ulang supaya terdengar alami dan menjawab pesan terakhir, tanpa mengubah fakta, nama tipe, atau angkanya:\n${answer.text}`,
    kartu ? `KARTU YANG TAMPIL:\n${kartu}` : "KARTU YANG TAMPIL: tidak ada",
    `TOMBOL YANG TAMPIL: ${tombol || "tidak ada"}`,
  ].join("\n");
}
