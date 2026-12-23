import { estates } from "../content/estates.ts";
import { units } from "../content/units.ts";
import type { CityId, Unit, UnitStatus } from "./types.ts";

export type Urut = "harga-naik" | "harga-turun" | "luas" | "kamar";

export type Filter = {
  kota: CityId | "";
  estate: string;
  /** Harga tertinggi dalam juta rupiah. 0 berarti tanpa batas. */
  maks: number;
  /** Jumlah kamar tidur paling sedikit. */
  kt: number;
  status: UnitStatus | "";
  /** Jumlah lantai. 0 berarti semua. */
  lantai: number;
  kolam: boolean;
  q: string;
  urut: Urut;
};

export const filterKosong: Filter = { kota: "", estate: "", maks: 0, kt: 0, status: "", lantai: 0, kolam: false, q: "", urut: "harga-naik" };

const KOTA: CityId[] = ["bekasi", "tangsel", "bandung", "depok", "bogor", "jaktim"];
const URUT: Urut[] = ["harga-naik", "harga-turun", "luas", "kamar"];

const bulat = (nilai: string | null, bawah: number, atas: number) => {
  const angka = Number(nilai);
  return Number.isFinite(angka) && angka >= bawah && angka <= atas ? Math.round(angka) : 0;
};

/** Membaca filter dari parameter alamat, misalnya `?kota=bandung&maks=4000&kt=3`. */
export function bacaFilter(params: URLSearchParams): Filter {
  const kota = params.get("kota") ?? "";
  const estate = params.get("perumahan") ?? "";
  const status = params.get("status") ?? "";
  const urut = params.get("urut") ?? "";
  return {
    kota: (KOTA as string[]).includes(kota) ? (kota as CityId) : "",
    estate: estates.some((item) => item.slug === estate) ? estate : "",
    maks: bulat(params.get("maks"), 100, 100_000),
    kt: bulat(params.get("kt"), 1, 6),
    status: status === "siap-huni" || status === "indent" ? status : "",
    lantai: bulat(params.get("lantai"), 1, 3),
    kolam: params.get("kolam") === "1",
    q: (params.get("q") ?? "").slice(0, 60),
    urut: (URUT as string[]).includes(urut) ? (urut as Urut) : "harga-naik",
  };
}

/** Menulis filter ke parameter alamat. Nilai bawaan tidak ditulis. */
export function tulisFilter(filter: Filter): string {
  const params = new URLSearchParams();
  if (filter.kota) params.set("kota", filter.kota);
  if (filter.estate) params.set("perumahan", filter.estate);
  if (filter.maks) params.set("maks", String(filter.maks));
  if (filter.kt) params.set("kt", String(filter.kt));
  if (filter.status) params.set("status", filter.status);
  if (filter.lantai) params.set("lantai", String(filter.lantai));
  if (filter.kolam) params.set("kolam", "1");
  if (filter.q.trim()) params.set("q", filter.q.trim());
  if (filter.urut !== "harga-naik") params.set("urut", filter.urut);
  return params.toString();
}

const estateOf = (unit: Unit) => estates.find((estate) => estate.slug === unit.estate)!;

function cocokKata(unit: Unit, kata: string): boolean {
  const estate = estateOf(unit);
  const bahan = [unit.name, estate.name, estate.area.id, estate.area.en, unit.ringkas.id, unit.ringkas.en].join(" ").toLowerCase();
  return kata
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((potong) => bahan.includes(potong));
}

export function cari(filter: Filter, daftar: Unit[] = units): Unit[] {
  const hasil = daftar.filter((unit) => {
    const estate = estateOf(unit);
    if (filter.kota && estate.city !== filter.kota) return false;
    if (filter.estate && unit.estate !== filter.estate) return false;
    if (filter.maks && unit.harga > filter.maks) return false;
    if (filter.kt && unit.kt < filter.kt) return false;
    if (filter.status && unit.status !== filter.status) return false;
    if (filter.lantai && unit.lantai !== filter.lantai) return false;
    if (filter.kolam && !unit.kolam) return false;
    if (filter.q.trim() && !cocokKata(unit, filter.q)) return false;
    return true;
  });
  const urutan: Record<Urut, (a: Unit, b: Unit) => number> = {
    "harga-naik": (a, b) => a.harga - b.harga,
    "harga-turun": (a, b) => b.harga - a.harga,
    luas: (a, b) => b.lt - a.lt || b.lb - a.lb,
    kamar: (a, b) => b.kt + b.ktPlus - (a.kt + a.ktPlus) || a.harga - b.harga,
  };
  return [...hasil].sort(urutan[filter.urut]);
}

/** Berapa filter yang sedang aktif, untuk label tombol "Hapus filter". */
export function jumlahAktif(filter: Filter): number {
  return [filter.kota, filter.estate, filter.maks, filter.kt, filter.status, filter.lantai, filter.kolam, filter.q.trim()].filter(Boolean).length;
}
