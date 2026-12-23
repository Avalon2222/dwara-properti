/** Semua nilai uang di berkas ini dalam rupiah penuh. */

export type KprInput = {
  harga: number;
  dpPersen: number;
  tenorTahun: number;
  /** Bunga tetap per tahun (persen) selama masa promo. */
  bungaFix: number;
  tahunFix: number;
  /** Bunga mengambang per tahun (persen) setelah masa promo. */
  bungaFloating: number;
};

export type KprHasil = {
  dp: number;
  pokok: number;
  cicilanFix: number;
  cicilanFloating: number;
  sisaSetelahFix: number;
  totalBunga: number;
  totalBayar: number;
  gajiMinimal: number;
  /** Sisa pokok di akhir setiap tahun, dimulai dari tahun ke-0. */
  jadwal: { tahun: number; sisa: number; cicilan: number }[];
};

/** Batas wajar porsi cicilan terhadap penghasilan bulanan. */
export const RASIO_CICILAN = 1 / 3;

export const BATAS = { dpMin: 5, dpMax: 80, tenorMin: 5, tenorMax: 25, bungaMin: 1, bungaMax: 18 };

const jepit = (nilai: number, bawah: number, atas: number) => Math.min(atas, Math.max(bawah, nilai));

/** Cicilan anuitas per bulan. */
export function anuitas(pokok: number, bungaTahunan: number, bulan: number): number {
  if (pokok <= 0 || bulan <= 0) return 0;
  const r = bungaTahunan / 100 / 12;
  if (r === 0) return pokok / bulan;
  return (pokok * r) / (1 - Math.pow(1 + r, -bulan));
}

/** Sisa pokok setelah sejumlah bulan pembayaran anuitas. */
export function sisaPokok(pokok: number, bungaTahunan: number, bulan: number, sudahBayar: number): number {
  const r = bungaTahunan / 100 / 12;
  const n = Math.min(sudahBayar, bulan);
  if (r === 0) return pokok * (1 - n / bulan);
  const cicilan = anuitas(pokok, bungaTahunan, bulan);
  return pokok * Math.pow(1 + r, n) - (cicilan * (Math.pow(1 + r, n) - 1)) / r;
}

export function rapikan(input: KprInput): KprInput {
  const tenorTahun = Math.round(jepit(input.tenorTahun, BATAS.tenorMin, BATAS.tenorMax));
  return {
    harga: Math.max(0, input.harga),
    dpPersen: jepit(input.dpPersen, BATAS.dpMin, BATAS.dpMax),
    tenorTahun,
    bungaFix: jepit(input.bungaFix, BATAS.bungaMin, BATAS.bungaMax),
    tahunFix: Math.round(jepit(input.tahunFix, 1, tenorTahun)),
    bungaFloating: jepit(input.bungaFloating, BATAS.bungaMin, BATAS.bungaMax),
  };
}

/**
 * Simulasi KPR dengan bunga tetap di awal lalu mengambang. Setelah masa tetap,
 * sisa pokok dihitung ulang dengan bunga mengambang untuk sisa tenor.
 */
export function simulasi(mentah: KprInput): KprHasil {
  const input = rapikan(mentah);
  const dp = (input.harga * input.dpPersen) / 100;
  const pokok = input.harga - dp;
  const bulan = input.tenorTahun * 12;
  const bulanFix = input.tahunFix * 12;
  const cicilanFix = anuitas(pokok, input.bungaFix, bulan);
  const sisaSetelahFix = bulanFix >= bulan ? 0 : sisaPokok(pokok, input.bungaFix, bulan, bulanFix);
  const cicilanFloating = bulanFix >= bulan ? cicilanFix : anuitas(sisaSetelahFix, input.bungaFloating, bulan - bulanFix);
  const totalBayar = cicilanFix * Math.min(bulanFix, bulan) + cicilanFloating * Math.max(0, bulan - bulanFix);

  const jadwal: KprHasil["jadwal"] = [];
  for (let tahun = 0; tahun <= input.tenorTahun; tahun++) {
    const lewat = tahun * 12;
    const sisa = lewat <= bulanFix ? sisaPokok(pokok, input.bungaFix, bulan, lewat) : sisaPokok(sisaSetelahFix, input.bungaFloating, bulan - bulanFix, lewat - bulanFix);
    jadwal.push({ tahun, sisa: Math.max(0, sisa), cicilan: tahun < input.tahunFix ? cicilanFix : cicilanFloating });
  }

  return {
    dp,
    pokok,
    cicilanFix,
    cicilanFloating,
    sisaSetelahFix,
    totalBunga: totalBayar - pokok,
    totalBayar,
    gajiMinimal: Math.max(cicilanFix, cicilanFloating) / RASIO_CICILAN,
    jadwal,
  };
}

export type BiayaAwal = { bphtb: number; notaris: number; provisi: number; administrasi: number; asuransi: number; total: number };

/** Nilai perolehan tidak kena pajak paling rendah secara nasional. Tiap daerah boleh menetapkan lebih tinggi. */
export const NPOPTKP = 80_000_000;

/** Perkiraan biaya di luar uang muka. Angka sebenarnya ditetapkan bank, notaris, dan pemerintah daerah. */
export function biayaAwal(harga: number, pokok: number): BiayaAwal {
  const bphtb = Math.max(0, harga - NPOPTKP) * 0.05;
  const notaris = harga * 0.0125;
  const provisi = pokok * 0.01;
  const administrasi = pokok > 0 ? 1_000_000 : 0;
  const asuransi = pokok * 0.015;
  return { bphtb, notaris, provisi, administrasi, asuransi, total: bphtb + notaris + provisi + administrasi + asuransi };
}

export type Kemampuan = { cicilanMaks: number; pokokMaks: number; hargaMaks: number };

/**
 * Harga rumah tertinggi yang masih wajar untuk sebuah penghasilan. Dihitung dengan
 * bunga mengambang supaya cicilan tetap aman setelah masa promo berakhir.
 */
export function kemampuan(penghasilan: number, cicilanLain: number, dpPersen: number, tenorTahun: number, bunga: number): Kemampuan {
  const cicilanMaks = Math.max(0, penghasilan * RASIO_CICILAN - cicilanLain);
  const bulan = Math.round(jepit(tenorTahun, BATAS.tenorMin, BATAS.tenorMax)) * 12;
  const r = bunga / 100 / 12;
  const pokokMaks = r === 0 ? cicilanMaks * bulan : (cicilanMaks * (1 - Math.pow(1 + r, -bulan))) / r;
  const dp = jepit(dpPersen, BATAS.dpMin, BATAS.dpMax) / 100;
  return { cicilanMaks, pokokMaks, hargaMaks: pokokMaks / (1 - dp) };
}
