import { estates } from "../../content/estates.ts";
import { units } from "../../content/units.ts";
import type { Urut } from "../search.ts";
import type { CityId, Estate, Unit, UnitStatus } from "../types.ts";

/** Huruf kecil, tanpa aksen, spasi dirapikan. Semua pembacaan memakai bentuk ini. */
export const rapi = (teks: string) =>
  teks
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[“”"'`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export type Uang = { nilai: number; awal: number; akhir: number };

const KALI: Record<string, number> = {
  miliar: 1e9,
  milyar: 1e9,
  milliar: 1e9,
  billion: 1e9,
  bn: 1e9,
  m: 1e9,
  juta: 1e6,
  jt: 1e6,
  million: 1e6,
  mn: 1e6,
  mio: 1e6,
  ribu: 1e3,
  rb: 1e3,
  k: 1e3,
};

const POLA_UANG = /(rp\.?\s*|idr\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)(?:\s*(miliar|milyar|milliar|billion|bn|m|juta|jt|million|mn|mio|ribu|rb|k))?(?![a-z0-9²])/g;

/**
 * Semua nominal rupiah di sebuah teks: "Rp 2,15 M", "850 jt", "Rp 13.512.000", "IDR 2.15 bn".
 * Angka tanpa satuan dan tanpa awalan Rp tidak dianggap uang.
 */
export function bacaUang(teks: string): Uang[] {
  const hasil: Uang[] = [];
  for (const cocok of teks.matchAll(POLA_UANG)) {
    const [semua, awalan, angka, satuan] = cocok;
    const awal = cocok.index;
    if (!awalan && !satuan) continue;
    if (satuan === "m" && !awalan) {
      // "6 m" setelah kata ukuran, atau "6 x 15 m", berarti meter.
      const sebelum = teks.slice(Math.max(0, awal - 18), awal);
      const sesudah = teks.slice(awal + semua.length, awal + semua.length + 10);
      if (/(x|×|lebar|panjang|luas|tinggi|ukuran|plafon|ceiling|wide|long|tanah|bangunan)\s*$/.test(sebelum) || /^\s*(x|×|persegi|meter)/.test(sesudah)) continue;
    }
    const ribuan = /^\d{1,3}(?:[.,]\d{3})+$/.test(angka);
    let nilai: number;
    if (ribuan && (!satuan || KALI[satuan] === 1e6 || /[.,]\d{3}[.,]/.test(angka))) {
      nilai = Number(angka.replace(/[.,]/g, "")) * (satuan ? KALI[satuan] : 1);
    } else {
      nilai = Number(angka.replace(",", ".")) * (satuan ? KALI[satuan] : 1);
    }
    if (Number.isFinite(nilai) && nilai > 0) hasil.push({ nilai, awal, akhir: awal + semua.length });
  }
  return hasil;
}

/** Semua persen di sebuah teks, misalnya "20%" atau "4,9 persen". */
export function bacaPersen(teks: string): number[] {
  return [...teks.matchAll(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:%|persen|percent)/g)].map((cocok) => Number(cocok[1].replace(",", ".")));
}

const KOTA: [CityId, RegExp][] = [
  ["bekasi", /bekasi|jatiasih/],
  ["tangsel", /tangsel|tangerang|serpong|\bbsd\b/],
  ["bandung", /bandung|dago/],
  ["depok", /depok|cinere/],
  ["bogor", /bogor|sentul/],
  ["jaktim", /jaktim|jakarta timur|east jakarta|cibubur|jakarta/],
];

/** Nama pendek tipe yang juga kata sehari-hari, jadi harus diawali "tipe" atau nama perumahannya. */
const RANCU = new Set(["teras", "danau", "senja", "grand"]);

/** Pola kata utuh: tidak cocok di tengah kata lain. Spasi dan tanda hubung boleh bertukar. */
export const pola = (kata: string) => new RegExp(`(?<![a-z0-9])${kata.replace(/[-\s]+/g, "[-\\s]*")}(?![a-z0-9])`);

const POLA_UNIT: { unit: Unit; pola: RegExp[] }[] = units.map((unit) => {
  const nama = unit.name.toLowerCase();
  const pendek = nama.replace(/^tipe /, "");
  const depan = unit.estate.split("-")[0];
  const daftar = [pola(nama), pola(`${depan} ${pendek.replace(new RegExp(`^${depan} `), "")}`), pola(`type ${pendek}`)];
  if (!RANCU.has(pendek)) daftar.push(pola(pendek));
  return { unit, pola: daftar };
});

const POLA_ESTATE: { estate: Estate; pola: RegExp }[] = estates.map((estate) => ({ estate, pola: pola(estate.name.toLowerCase().split(" ")[0]) }));

/** Tipe unit yang disebut, urut sesuai kemunculannya di teks. */
export function bacaUnit(teks: string): Unit[] {
  const temuan: { unit: Unit; di: number }[] = [];
  for (const { unit, pola: daftar } of POLA_UNIT) {
    const di = Math.min(...daftar.map((satu) => teks.search(satu)).filter((letak) => letak >= 0));
    if (Number.isFinite(di)) temuan.push({ unit, di });
  }
  return temuan.sort((a, b) => a.di - b.di).map((item) => item.unit);
}

export function bacaSemuaEstate(teks: string): Estate[] {
  return POLA_ESTATE.filter((item) => item.pola.test(teks)).map((item) => item.estate);
}

export function bacaEstate(teks: string): Estate | undefined {
  return bacaSemuaEstate(teks)[0];
}

const BILANGAN: Record<string, number> = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, one: 1, two: 2, three: 3, four: 4, five: 5 };

export type Bacaan = {
  units: Unit[];
  estate?: Estate;
  kota?: CityId;
  /** Batas atas harga rumah, dalam rupiah. */
  harga?: number;
  /** Batas bawah harga rumah, dalam rupiah. */
  hargaMin?: number;
  /** Penghasilan per bulan, dalam rupiah. */
  gaji?: number;
  /** Cicilan per bulan yang diinginkan, dalam rupiah. */
  cicilan?: number;
  dp?: number;
  tenor?: number;
  kt?: number;
  lantai?: number;
  kolam: boolean;
  status?: UnitStatus;
  urut?: Urut;
};

const sebelum = (teks: string, uang: Uang, panjang = 30) => teks.slice(Math.max(0, uang.awal - panjang), uang.awal);
const sesudah = (teks: string, uang: Uang, panjang = 24) => teks.slice(uang.akhir, uang.akhir + panjang);

/** Membaca isi satu pesan yang sudah dirapikan. */
export function baca(teks: string): Bacaan {
  const hasil: Bacaan = { units: bacaUnit(teks), kolam: /kolam|pool/.test(teks) };
  hasil.estate = bacaEstate(teks);
  hasil.kota = KOTA.find(([, kata]) => kata.test(teks))?.[0];

  const dpPersen = teks.match(/(?:\bdp\b|uang muka|down ?payment)[^0-9%]{0,14}(\d{1,2}(?:[.,]\d)?)\s*(?:%|persen|percent)/) ?? teks.match(/(\d{1,2}(?:[.,]\d)?)\s*(?:%|persen|percent)\s*(?:\bdp\b|uang muka|down)/);
  if (dpPersen) hasil.dp = Number(dpPersen[1].replace(",", "."));

  for (const uang of bacaUang(teks)) {
    const depan = sebelum(teks, uang);
    const belakang = sesudah(teks, uang);
    const perBulan = /^\s*(?:an\s+)?(?:per bulan|sebulan|\/ ?bulan|\/ ?bln|per bln|a month|per month|\/ ?month|monthly|tiap bulan)/.test(belakang);
    if (/(?:gaji|penghasilan|pendapatan|income|salary|earn|take home|\bthp\b)[^.;]{0,26}$/.test(depan) || /^[^.;]{0,14}(?:gaji|penghasilan|pendapatan|income|salary)/.test(belakang)) {
      hasil.gaji ??= uang.nilai;
    } else if (/(?:\bdp\b|uang muka|down ?payment)[^.;%]{0,14}$/.test(depan)) {
      // Uang muka dalam rupiah diubah ke persen setelah harga rumahnya diketahui.
      hasil.dp ??= -uang.nilai;
    } else if (/(?:cicilan|angsuran|nyicil|installments?|instalments?|monthly payment)[^.;]{0,28}$/.test(depan) || perBulan) {
      hasil.cicilan ??= uang.nilai;
    } else if (/(?:di atas|diatas|lebih dari|minimal|min\.?|above|over|more than|at least|mulai dari)\s*$/.test(depan)) {
      hasil.hargaMin ??= uang.nilai;
    } else if (/(?:sekitar|kisaran|kurang lebih|around|about|roughly|\+-|±)\s*$/.test(depan) || /^\s*-?an\b/.test(belakang)) {
      hasil.harga ??= uang.nilai * 1.1;
    } else {
      hasil.harga ??= uang.nilai;
    }
  }

  const tenor = teks.match(/(\d{1,2})\s*(?:tahun|thn|th|years?|yrs?)(?![a-z])/);
  if (tenor && Number(tenor[1]) >= 5 && Number(tenor[1]) <= 25) hasil.tenor = Number(tenor[1]);

  const kamar = teks.match(/(\d|satu|dua|tiga|empat|lima|one|two|three|four|five)[\s-]*(?:\+\s*\d\s*)?(?:kt\b|kamar tidur|kamar(?! mandi)|bedrooms?|beds?\b|br\b)/);
  if (kamar) hasil.kt = BILANGAN[kamar[1]] ?? Number(kamar[1]);

  if (/(?:\b1|satu|single|one)[\s-]*(?:lantai|storey|story|floor)|tanpa tangga|no stairs|tidak bertingkat|bungalow/.test(teks)) hasil.lantai = 1;
  else if (/(?:\b2|dua|two|double)[\s-]*(?:lantai|storey|story|floors?)|bertingkat|tingkat/.test(teks)) hasil.lantai = 2;

  if (/siap huni|ready stock|ready to move|langsung huni|move[- ]in ready|sudah jadi/.test(teks)) hasil.status = "siap-huni";
  else if (/\binden(?:t)?\b|built to order/.test(teks)) hasil.status = "indent";

  if (/termahal|paling mahal|most expensive|paling mewah|termewah|luxur|mewah|premium/.test(teks)) hasil.urut = "harga-turun";
  else if (/terluas|paling luas|paling besar|terbesar|largest|biggest/.test(teks)) hasil.urut = "luas";
  else if (/termurah|paling murah|cheapest|most affordable|terjangkau|murah/.test(teks)) hasil.urut = "harga-naik";

  return hasil;
}
