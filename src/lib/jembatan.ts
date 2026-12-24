import { tulisFilter } from "./search.ts";
import type { Filter } from "./search.ts";

/** Nama peristiwa yang dipakai bagian-bagian halaman untuk saling memberi tahu. */
export const PERISTIWA = { filter: "dwara:filter", kpr: "dwara:kpr", survei: "dwara:survei" } as const;

export type IsiKpr = { unit?: string; harga?: number; dp?: number; tenor?: number; penghasilan?: number };
export type IsiSurvei = { estate?: string; unit?: string };

const gerak = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");

function gulirKe(id: string) {
  const tujuan = document.getElementById(id);
  if (tujuan) tujuan.scrollIntoView({ behavior: gerak(), block: "start" });
}

/** Menggulir ke paling atas dan melepas #bagian dari alamat. */
export function keAtas() {
  if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  window.scrollTo({ top: 0, behavior: gerak() });
}

function kirim<T>(nama: string, detail: T, id: string) {
  if (!document.getElementById(id)) {
    // Bagian tujuan hanya ada di beranda.
    window.sessionStorage.setItem(nama, JSON.stringify(detail));
    window.location.href = `/#${id}`;
    return;
  }
  window.dispatchEvent(new CustomEvent(nama, { detail }));
  gulirKe(id);
}

/** Mengisi pencarian unit lalu menggulir ke sana. */
export function terapkanFilter(filter: Filter) {
  const query = tulisFilter(filter);
  if (document.getElementById("unit")) window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  kirim(PERISTIWA.filter, filter, "unit");
}

/** Mengisi simulasi KPR lalu menggulir ke sana. */
export function bukaKpr(isi: IsiKpr) {
  kirim(PERISTIWA.kpr, isi, "kpr");
}

/** Mengisi formulir survei lalu menggulir ke sana. */
export function bukaSurvei(isi: IsiSurvei) {
  kirim(PERISTIWA.survei, isi, "survei");
}

/** Mengambil isian yang dititipkan halaman lain sebelum pindah ke beranda. */
export function ambilTitipan<T>(nama: string): T | null {
  try {
    const mentah = window.sessionStorage.getItem(nama);
    if (!mentah) return null;
    window.sessionStorage.removeItem(nama);
    return JSON.parse(mentah) as T;
  } catch {
    return null;
  }
}
