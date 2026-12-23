import { units } from "../content/units.ts";

export type LotStatus = "tersedia" | "dipesan" | "terjual";

export type Lot = {
  id: string;
  blok: string;
  no: number;
  unit: string;
  /** Luas tanah kavling ini, dalam m². Kavling hook lebih luas. */
  lt: number;
  /** Harga kavling ini dalam juta rupiah, termasuk premi posisi. */
  harga: number;
  status: LotStatus;
  hook: boolean;
  /** Bersebelahan dengan taman, danau, atau clubhouse. */
  tepi: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Sisi kavling yang menghadap jalan. */
  muka: "atas" | "bawah";
};

export type FeatureKind = "taman" | "danau" | "clubhouse";
export type SitePlan = {
  lebar: number;
  tinggi: number;
  lots: Lot[];
  jalan: { x: number; y: number; w: number; h: number }[];
  fitur: { kind: FeatureKind; x: number; y: number; w: number; h: number };
  gerbang: { x: number; y: number };
  blok: { id: string; x: number; y: number }[];
};

type RowPlan = { blok: string; unit: string; jumlah: number };
type EstatePlan = { fitur: FeatureKind; terjual: number; dipesan: number; rows: [RowPlan, RowPlan, RowPlan, RowPlan] };

/** Susunan kavling di cluster yang sedang dipasarkan. Empat baris, dua jalan lingkungan, satu bulevar. */
const plans: Record<string, EstatePlan> = {
  "kayana-terrace": {
    fitur: "taman",
    terjual: 0.46,
    dipesan: 0.12,
    rows: [
      { blok: "A", unit: "kayana-teras", jumlah: 8 },
      { blok: "B", unit: "kayana-teras", jumlah: 6 },
      { blok: "C", unit: "kayana-loft", jumlah: 9 },
      { blok: "D", unit: "kayana-loft", jumlah: 12 },
    ],
  },
  "sagara-villas": {
    fitur: "danau",
    terjual: 0.4,
    dipesan: 0.15,
    rows: [
      { blok: "A", unit: "sagara-9", jumlah: 7 },
      { blok: "B", unit: "sagara-12", jumlah: 5 },
      { blok: "C", unit: "sagara-grand", jumlah: 4 },
      { blok: "D", unit: "sagara-9", jumlah: 7 },
    ],
  },
  "lembayung-dago": {
    fitur: "taman",
    terjual: 0.52,
    dipesan: 0.1,
    rows: [
      { blok: "A", unit: "lembayung-senja", jumlah: 6 },
      { blok: "B", unit: "lembayung-senja", jumlah: 4 },
      { blok: "C", unit: "lembayung-rembang", jumlah: 5 },
      { blok: "D", unit: "lembayung-rembang", jumlah: 7 },
    ],
  },
  "navara-park": {
    fitur: "taman",
    terjual: 0.5,
    dipesan: 0.12,
    rows: [
      { blok: "A", unit: "navara-nava", jumlah: 8 },
      { blok: "B", unit: "navara-nava", jumlah: 6 },
      { blok: "C", unit: "navara-vara", jumlah: 7 },
      { blok: "D", unit: "navara-vara", jumlah: 10 },
    ],
  },
  "arunya-hills": {
    fitur: "clubhouse",
    terjual: 0.5,
    dipesan: 0.1,
    rows: [
      { blok: "A", unit: "arunya-giri", jumlah: 6 },
      { blok: "B", unit: "arunya-arun", jumlah: 5 },
      { blok: "C", unit: "arunya-arun", jumlah: 5 },
      { blok: "D", unit: "arunya-giri", jumlah: 7 },
    ],
  },
  "samara-lakeside": {
    fitur: "danau",
    terjual: 0.42,
    dipesan: 0.14,
    rows: [
      { blok: "A", unit: "samara-danau", jumlah: 8 },
      { blok: "B", unit: "samara-tepian", jumlah: 4 },
      { blok: "C", unit: "samara-tepian", jumlah: 4 },
      { blok: "D", unit: "samara-danau", jumlah: 9 },
    ],
  },
};

export const PREMI = { hook: 0.03, tepi: 0.05 };

const LEBAR = 1000;
const TINGGI = 600;
const KIRI = 96;
const KANAN = 964;
/** Batas timur baris luar, sebelum jalan kolektor. */
const TIMUR = 930;
const FITUR_X = 752;
/** y atas tiap baris kavling dan sisi yang menghadap jalan. */
const BARIS = [
  { y: 52, muka: "bawah" as const },
  { y: 166, muka: "atas" as const },
  { y: 352, muka: "bawah" as const },
  { y: 466, muka: "atas" as const },
];
const TINGGI_LOT = 86;

function acak(benih: string): () => number {
  let h = 1779033703 ^ benih.length;
  for (let i = 0; i < benih.length; i++) {
    h = Math.imul(h ^ benih.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map<string, SitePlan>();

export function sitePlan(estate: string): SitePlan | null {
  const plan = plans[estate];
  if (!plan) return null;
  const jadi = cache.get(estate);
  if (jadi) return jadi;

  const rand = acak(estate);
  const lots: Lot[] = [];
  const blok: SitePlan["blok"] = [];

  plan.rows.forEach((row, index) => {
    const unit = units.find((item) => item.slug === row.unit)!;
    const tengah = index === 1 || index === 2;
    const ujung = tengah ? FITUR_X - 14 : TIMUR;
    const lebar = (ujung - KIRI) / row.jumlah;
    const { y, muka } = BARIS[index];
    blok.push({ id: row.blok, x: KIRI - 26, y: y + TINGGI_LOT / 2 });
    for (let i = 0; i < row.jumlah; i++) {
      const hook = i === 0 || (!tengah && i === row.jumlah - 1);
      const tepi = tengah && i === row.jumlah - 1;
      const acakan = rand();
      const status: LotStatus = acakan < plan.terjual ? "terjual" : acakan < plan.terjual + plan.dipesan ? "dipesan" : "tersedia";
      const premi = (hook ? PREMI.hook : 0) + (tepi ? PREMI.tepi : 0);
      lots.push({
        id: `${row.blok}-${String(i + 1).padStart(2, "0")}`,
        blok: row.blok,
        no: i + 1,
        unit: unit.slug,
        lt: Math.round(unit.lt * (hook ? 1.15 : 1)),
        harga: Math.round((unit.harga * (1 + premi)) / 5) * 5,
        status,
        hook,
        tepi,
        x: KIRI + i * lebar,
        y,
        w: lebar,
        h: TINGGI_LOT,
        muka,
      });
    }
  });

  // Setiap tipe selalu punya paling sedikit tiga kavling yang masih bisa dipilih.
  for (const slug of new Set(lots.map((lot) => lot.unit))) {
    const milik = lots.filter((lot) => lot.unit === slug);
    let kurang = 3 - milik.filter((lot) => lot.status === "tersedia").length;
    for (const lot of milik) {
      if (kurang <= 0) break;
      if (lot.status !== "tersedia" && !lot.hook) {
        lot.status = "tersedia";
        kurang--;
      }
    }
  }

  const hasil: SitePlan = {
    lebar: LEBAR,
    tinggi: TINGGI,
    lots,
    jalan: [
      { x: 56, y: 140, w: KANAN - 56, h: 24 },
      { x: 20, y: 286, w: FITUR_X - 34, h: 30 },
      { x: 56, y: 440, w: KANAN - 56, h: 24 },
      { x: 56, y: 140, w: 24, h: 324 },
      { x: KANAN - 24, y: 140, w: 24, h: 324 },
    ],
    fitur: { kind: plan.fitur, x: FITUR_X, y: 176, w: KANAN - 36 - FITUR_X, h: 252 },
    gerbang: { x: 20, y: 301 },
    blok,
  };
  cache.set(estate, hasil);
  return hasil;
}

export type Stok = { tersedia: number; dipesan: number; terjual: number; total: number };

function hitung(lots: Lot[]): Stok {
  const stok: Stok = { tersedia: 0, dipesan: 0, terjual: 0, total: lots.length };
  for (const lot of lots) stok[lot.status]++;
  return stok;
}

/** Ketersediaan kavling sebuah tipe unit di cluster yang sedang dipasarkan. */
export function stokUnit(unitSlug: string): Stok {
  const unit = units.find((item) => item.slug === unitSlug);
  const plan = unit ? sitePlan(unit.estate) : null;
  return hitung(plan ? plan.lots.filter((lot) => lot.unit === unitSlug) : []);
}

export function stokEstate(estate: string): Stok {
  return hitung(sitePlan(estate)?.lots ?? []);
}

export function lotById(estate: string, id: string): Lot | undefined {
  return sitePlan(estate)?.lots.find((lot) => lot.id === id.toUpperCase());
}

/** Kavling tersedia dengan harga paling rendah untuk sebuah tipe. */
export function lotTermurah(unitSlug: string): Lot | undefined {
  const unit = units.find((item) => item.slug === unitSlug);
  const plan = unit ? sitePlan(unit.estate) : null;
  return plan?.lots.filter((lot) => lot.unit === unitSlug && lot.status === "tersedia").sort((a, b) => a.harga - b.harga || a.no - b.no)[0];
}
