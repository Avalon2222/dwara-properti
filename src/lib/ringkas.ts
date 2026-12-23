import { estates } from "../content/estates.ts";
import { kprDefault } from "../content/site.ts";
import { units } from "../content/units.ts";
import { jutaKeRupiah } from "./format.ts";
import { simulasi } from "./kpr.ts";
import { stokEstate } from "./siteplan.ts";
import type { Estate, Lang, Unit } from "./types.ts";

/** Cicilan bulan pertama dengan asumsi bawaan situs. */
export function cicilanAwal(unit: Unit): number {
  return simulasi({ harga: jutaKeRupiah(unit.harga), ...kprDefault }).cicilanFix;
}

export const estateOf = (unit: Unit): Estate => estates.find((estate) => estate.slug === unit.estate)!;

/** Harga terendah di sebuah perumahan, dalam juta rupiah. */
export function hargaMulai(estate: string): number {
  return Math.min(...units.filter((unit) => unit.estate === estate).map((unit) => unit.harga));
}

export function jumlahKamar(unit: Unit, lang: Lang): string {
  const plus = unit.ktPlus ? `+${unit.ktPlus}` : "";
  return `${unit.kt}${plus} ${lang === "id" ? "KT" : unit.kt + unit.ktPlus > 1 ? "beds" : "bed"}`;
}

export function labelStatus(unit: Unit, lang: Lang): string {
  if (unit.status === "siap-huni") return lang === "id" ? "Siap huni" : "Ready to move in";
  return lang === "id" ? `Indent ${unit.indentBulan} bulan` : `${unit.indentBulan}-month build`;
}

/** Angka ringkas untuk seluruh situs. */
export function ringkasan() {
  const tersedia = estates.reduce((jumlah, estate) => jumlah + stokEstate(estate.slug).tersedia, 0);
  return { perumahan: estates.length, tipe: units.length, tersedia, mulai: Math.min(...units.map((unit) => unit.harga)), kota: new Set(estates.map((estate) => estate.city)).size };
}
