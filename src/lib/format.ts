import type { Lang } from "./types.ts";

const JUTA = 1_000_000;

function desimal(nilai: number, digit: number, lang: Lang): string {
  return nilai.toLocaleString(lang === "id" ? "id-ID" : "en-US", { minimumFractionDigits: 0, maximumFractionDigits: digit });
}

/** Harga ringkas dari nilai dalam juta rupiah: 1280 menjadi "Rp 1,28 M", 850 menjadi "Rp 850 jt". */
export function hargaRingkas(juta: number, lang: Lang = "id"): string {
  if (juta >= 1000) return lang === "id" ? `Rp ${desimal(juta / 1000, 2, lang)} M` : `IDR ${desimal(juta / 1000, 2, lang)} bn`;
  return lang === "id" ? `Rp ${desimal(juta, 0, lang)} jt` : `IDR ${desimal(juta, 0, lang)} mn`;
}

/** Nominal rupiah penuh menjadi bentuk ringkas, misalnya 9.840.000 menjadi "Rp 9,84 jt". */
export function rupiahRingkas(rupiah: number, lang: Lang = "id"): string {
  const juta = rupiah / JUTA;
  if (juta >= 1000) return hargaRingkas(juta, lang);
  if (juta >= 1) return lang === "id" ? `Rp ${desimal(juta, juta >= 100 ? 0 : juta >= 10 ? 1 : 2, lang)} jt` : `IDR ${desimal(juta, juta >= 100 ? 0 : juta >= 10 ? 1 : 2, lang)} mn`;
  return rupiahPenuh(rupiah, lang);
}

/** Nominal rupiah penuh: "Rp 12.345.000". */
export function rupiahPenuh(rupiah: number, lang: Lang = "id"): string {
  const bulat = Math.round(rupiah);
  return `${lang === "id" ? "Rp" : "IDR"} ${bulat.toLocaleString(lang === "id" ? "id-ID" : "en-US")}`;
}

export function angka(nilai: number, lang: Lang = "id", digit = 0): string {
  return desimal(nilai, digit, lang);
}

/** Ukuran ruang, misalnya "4,6 × 5,2 m". */
export function ukuran(lebar: number, panjang: number, lang: Lang = "id"): string {
  return `${desimal(lebar, 1, lang)} × ${desimal(panjang, 1, lang)} m`;
}

export const jutaKeRupiah = (juta: number) => juta * JUTA;
