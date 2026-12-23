import { estates } from "../content/estates.ts";
import { units } from "../content/units.ts";
import type { Lang } from "./types.ts";

export type Survei = { nama: string; wa: string; estate: string; unit: string; tanggal: string; jam: string; catatan: string };
export type Galat = Partial<Record<"nama" | "wa" | "estate" | "tanggal" | "jam", "wajib" | "format" | "penuh" | "rentang">>;

/** Jam mulai survei setiap hari, dalam WIB. Satu sesi berlangsung 90 menit. */
export const JAM = ["09.00", "11.00", "13.00", "15.00", "17.00"];
export const HARI_MAJU = 45;
export const LAMA_MENIT = 90;

const HARI_MS = 86_400_000;
const pad = (nilai: number) => String(nilai).padStart(2, "0");
const iso = (tanggal: Date) => `${tanggal.getUTCFullYear()}-${pad(tanggal.getUTCMonth() + 1)}-${pad(tanggal.getUTCDate())}`;

/** Tanggal hari ini di Jakarta (WIB, UTC+7), dalam bentuk YYYY-MM-DD. */
export function hariIniWib(now: Date = new Date()): string {
  return iso(new Date(now.getTime() + 7 * 3_600_000));
}

/** Survei bisa dipesan mulai besok sampai 45 hari ke depan. */
export function rentangTanggal(hariIni: string): { min: string; max: string } {
  const awal = new Date(`${hariIni}T00:00:00Z`).getTime();
  return { min: iso(new Date(awal + HARI_MS)), max: iso(new Date(awal + HARI_MAJU * HARI_MS)) };
}

function benih(teks: string): number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) h = Math.imul(h ^ teks.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Jam yang sudah terisi di sebuah perumahan pada tanggal tertentu. Data contoh, tetapi konsisten. */
export function jamTerisi(estate: string, tanggal: string): string[] {
  if (!estate || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return [];
  const hari = new Date(`${tanggal}T00:00:00Z`).getUTCDay();
  const akhirPekan = hari === 0 || hari === 6;
  const terisi = JAM.filter((jam) => benih(`${estate}|${tanggal}|${jam}`) % 100 < (akhirPekan ? 46 : 18));
  // Sesi terakhir selalu dibuka kalau yang lain penuh, supaya tidak ada hari yang tertutup sama sekali.
  return terisi.length === JAM.length ? terisi.slice(0, -1) : terisi;
}

/** Nomor WhatsApp Indonesia dalam bentuk 628xxx, atau null kalau tidak wajar. */
export function nomorWa(mentah: string): string | null {
  let angka = mentah.replace(/[^\d+]/g, "");
  if (angka.startsWith("+")) angka = angka.slice(1);
  if (angka.startsWith("0")) angka = `62${angka.slice(1)}`;
  else if (angka.startsWith("8")) angka = `62${angka}`;
  return /^628\d{7,11}$/.test(angka) ? angka : null;
}

export function periksa(data: Survei, hariIni: string): Galat {
  const galat: Galat = {};
  if (data.nama.trim().length < 2) galat.nama = "wajib";
  if (!data.wa.trim()) galat.wa = "wajib";
  else if (!nomorWa(data.wa)) galat.wa = "format";
  if (!estates.some((estate) => estate.slug === data.estate)) galat.estate = "wajib";
  const { min, max } = rentangTanggal(hariIni);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.tanggal)) galat.tanggal = "wajib";
  else if (data.tanggal < min || data.tanggal > max) galat.tanggal = "rentang";
  if (!JAM.includes(data.jam)) galat.jam = "wajib";
  else if (!galat.estate && !galat.tanggal && jamTerisi(data.estate, data.tanggal).includes(data.jam)) galat.jam = "penuh";
  return galat;
}

/** Kode pemesanan pendek, selalu sama untuk isian yang sama. */
export function kodeSurvei(data: Survei): string {
  const huruf = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let h = benih(`${data.nama.trim().toLowerCase()}|${nomorWa(data.wa) ?? data.wa}|${data.estate}|${data.tanggal}|${data.jam}`);
  let ekor = "";
  for (let i = 0; i < 4; i++) {
    ekor += huruf[h % huruf.length];
    h = Math.floor(h / huruf.length);
  }
  return `DW-${data.tanggal.slice(2).replace(/-/g, "")}-${ekor}`;
}

export function tanggalPanjang(tanggal: string, lang: Lang): string {
  return new Date(`${tanggal}T00:00:00Z`).toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

const namaEstate = (slug: string) => estates.find((estate) => estate.slug === slug)?.name ?? "";
const namaUnit = (slug: string) => units.find((unit) => unit.slug === slug)?.name ?? "";

/** Pesan WhatsApp yang siap dikirim pengunjung. */
export function pesanSurvei(data: Survei, lang: Lang): string {
  const unit = namaUnit(data.unit);
  const baris =
    lang === "id"
      ? [
          `Halo Dwara, saya ${data.nama.trim()} ingin survei.`,
          `Kode: ${kodeSurvei(data)}`,
          `Perumahan: ${namaEstate(data.estate)}${unit ? ` (${unit})` : ""}`,
          `Waktu: ${tanggalPanjang(data.tanggal, lang)}, pukul ${data.jam} WIB`,
          data.catatan.trim() ? `Catatan: ${data.catatan.trim()}` : "",
          "Mohon konfirmasinya. Terima kasih.",
        ]
      : [
          `Hello Dwara, this is ${data.nama.trim()}. I would like to book a viewing.`,
          `Code: ${kodeSurvei(data)}`,
          `Estate: ${namaEstate(data.estate)}${unit ? ` (${unit})` : ""}`,
          `Time: ${tanggalPanjang(data.tanggal, lang)}, ${data.jam} WIB`,
          data.catatan.trim() ? `Note: ${data.catatan.trim()}` : "",
          "Please confirm. Thank you.",
        ];
  return baris.filter(Boolean).join("\n");
}

/** Tautan WhatsApp. Tanpa nomor tujuan, WhatsApp meminta pengirim memilih kontak sendiri. */
export function tautanWa(teks: string, nomor = ""): string {
  return `https://wa.me/${nomor.replace(/\D/g, "")}?text=${encodeURIComponent(teks)}`;
}

const lipat = (teks: string) => teks.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Berkas kalender (.ics) untuk jadwal survei. Waktu ditulis dalam UTC. */
export function berkasIcs(data: Survei, lang: Lang, dibuat: Date = new Date()): string {
  const [jam, menit] = data.jam.split(".").map(Number);
  const mulai = new Date(`${data.tanggal}T00:00:00Z`).getTime() + (jam - 7) * 3_600_000 + menit * 60_000;
  const cap = (waktu: number) => new Date(waktu).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const estate = estates.find((item) => item.slug === data.estate);
  const judul = lang === "id" ? `Survei ${estate?.name ?? "perumahan"} bersama Dwara` : `Viewing at ${estate?.name ?? "the estate"} with Dwara`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dwara//Jadwal Survei//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${kodeSurvei(data).toLowerCase()}@dwara.example`,
    `DTSTAMP:${cap(dibuat.getTime())}`,
    `DTSTART:${cap(mulai)}`,
    `DTEND:${cap(mulai + LAMA_MENIT * 60_000)}`,
    `SUMMARY:${lipat(judul)}`,
    `LOCATION:${lipat(estate ? `${estate.name}, ${estate.area[lang]}` : "")}`,
    `DESCRIPTION:${lipat(pesanSurvei(data, lang))}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
