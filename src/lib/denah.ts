import { tx } from "./types.ts";
import type { Text, Unit } from "./types.ts";

export type PlanKind = "hidup" | "tidur" | "basah" | "luar" | "air" | "carport";
export type PlanRoom = { key: string; name: Text; jenis: PlanKind; x: number; y: number; w: number; h: number };
export type Floor = { name: Text; w: number; h: number; rooms: PlanRoom[] };

const r = (key: string, id: string, en: string, jenis: PlanKind, x: number, y: number, w: number, h: number): PlanRoom => ({ key, name: tx(id, en), jenis, x, y, w, h });

const DASAR = tx("Lantai dasar", "Ground floor");
const ATAS = tx("Lantai dua", "Upper floor");

/** Deretan kamar selebar `lebar` yang dibagi rata, diakhiri satu kamar mandi. */
function deretKamar(jumlah: number, mulai: number, x0: number, y: number, lebar: number, tinggi: number): PlanRoom[] {
  const mandi = 2.4;
  const tiap = (lebar - mandi) / jumlah;
  const kamar = Array.from({ length: jumlah }, (_, i) => r(`kt${mulai + i}`, `Kamar tidur ${mulai + i}`, `Bedroom ${mulai + i}`, "tidur", x0 + i * tiap, y, tiap, tinggi));
  return [...kamar, r("km-atas", "Kamar mandi", "Bathroom", "basah", x0 + jumlah * tiap, y, mandi, tinggi * 0.62)];
}

function satuLantai(): Floor[] {
  return [
    {
      name: DASAR,
      w: 14,
      h: 13.5,
      rooms: [
        r("taman", "Taman belakang", "Back garden", "luar", 0, 0, 14, 3),
        r("dapur", "Dapur", "Kitchen", "hidup", 0, 3, 4.2, 4),
        r("makan", "Ruang makan", "Dining room", "hidup", 4.2, 3, 3.8, 4),
        r("utama", "Kamar tidur utama", "Main bedroom", "tidur", 8, 3, 4, 4),
        r("km-utama", "KM utama", "En-suite", "basah", 12, 3, 2, 4),
        r("kt2", "Kamar tidur 2", "Bedroom 2", "tidur", 0, 7, 3.5, 3),
        r("km", "Kamar mandi", "Bathroom", "basah", 3.5, 7, 2, 3),
        r("keluarga", "Ruang keluarga", "Living room", "hidup", 5.5, 7, 5, 4.5),
        r("kt3", "Kamar tidur 3", "Bedroom 3", "tidur", 10.5, 7, 3.5, 3.5),
        r("carport", "Carport", "Carport", "carport", 0, 10, 5.5, 3.5),
        r("teras", "Teras", "Porch", "luar", 5.5, 11.5, 5, 2),
        r("taman-depan", "Taman depan", "Front garden", "luar", 10.5, 10.5, 3.5, 3),
      ],
    },
  ];
}

function kompak(): Floor[] {
  return [
    {
      name: DASAR,
      w: 6,
      h: 12.5,
      rooms: [
        r("taman", "Taman belakang", "Back garden", "luar", 0, 0, 6, 2),
        r("dapur", "Dapur dan ruang makan", "Kitchen and dining", "hidup", 0, 2, 3.6, 3.8),
        r("km", "Kamar mandi", "Bathroom", "basah", 3.6, 2, 2.4, 1.8),
        r("tangga", "Tangga", "Stairs", "hidup", 3.6, 3.8, 2.4, 2),
        r("keluarga", "Ruang keluarga", "Living room", "hidup", 0, 5.8, 6, 3.7),
        r("carport", "Carport", "Carport", "carport", 0, 9.5, 3.2, 3),
        r("teras", "Teras", "Porch", "luar", 3.2, 9.5, 2.8, 3),
      ],
    },
    {
      name: ATAS,
      w: 6,
      h: 8,
      rooms: [
        r("kt2", "Kamar tidur 2", "Bedroom 2", "tidur", 0, 0, 3, 4.5),
        r("kt3", "Kamar tidur 3", "Bedroom 3", "tidur", 3, 0, 3, 3),
        r("km-atas", "Kamar mandi", "Bathroom", "basah", 3, 3, 3, 1.5),
        r("utama", "Kamar tidur utama", "Main bedroom", "tidur", 0, 4.5, 6, 3.5),
      ],
    },
  ];
}

function keluarga(unit: Unit): Floor[] {
  const bawah = unit.ktPlus > 0 ? r("kerja", "Ruang kerja", "Study", "hidup", 5.4, 6.5, 3.6, 3.5) : r("kt-tamu", "Kamar tidur tamu", "Guest bedroom", "tidur", 5.4, 6.5, 3.6, 3.5);
  const lain = unit.kt - 1 - (unit.ktPlus > 0 ? 0 : 1);
  return [
    {
      name: DASAR,
      w: 9,
      h: 16,
      rooms: [
        r("taman", "Taman belakang", "Back garden", "luar", 0, 0, 9, 2.5),
        r("dapur", "Dapur", "Kitchen", "hidup", 0, 2.5, 4.5, 4),
        r("makan", "Ruang makan", "Dining room", "hidup", 4.5, 2.5, 4.5, 4),
        r("keluarga", "Ruang keluarga", "Living room", "hidup", 0, 6.5, 5.4, 5.5),
        bawah,
        r("km", "Kamar mandi", "Bathroom", "basah", 5.4, 10, 3.6, 2),
        r("carport", "Carport", "Carport", "carport", 0, 12, 5.4, 4),
        r("teras", "Teras", "Porch", "luar", 5.4, 12, 3.6, 4),
      ],
    },
    {
      name: ATAS,
      w: 9,
      h: 9.5,
      rooms: [
        r("utama", "Kamar tidur utama", "Main bedroom", "tidur", 0, 0, 5.6, 4.8),
        r("km-utama", "KM utama", "En-suite", "basah", 5.6, 0, 3.4, 2.6),
        r("balkon", "Balkon", "Balcony", "luar", 5.6, 2.6, 3.4, 2.2),
        ...deretKamar(lain, 2, 0, 4.8, 9, 4.7),
      ],
    },
  ];
}

function villa(unit: Unit): Floor[] {
  const belakang = unit.kolam
    ? [r("kolam", "Kolam pribadi", "Private pool", "air", 0, 0, 8.5, 3.6), r("dek", "Dek kolam", "Pool deck", "luar", 8.5, 0, 5.5, 3.6)]
    : [r("taman", "Taman belakang", "Back garden", "luar", 0, 0, 8.5, 3.6), r("dek", "Teras makan", "Dining terrace", "luar", 8.5, 0, 5.5, 3.6)];
  const sudut = unit.ktPlus > 0 ? r("kerja", "Ruang kerja", "Study", "hidup", 0, 12.6, 4.6, 3) : r("servis", "Ruang cuci", "Laundry", "basah", 0, 12.6, 4.6, 3);
  return [
    {
      name: DASAR,
      w: 14,
      h: 15.6,
      rooms: [
        ...belakang,
        r("keluarga", "Ruang keluarga", "Living room", "hidup", 0, 3.6, 8.5, 5.4),
        r("dapur", "Dapur", "Kitchen", "hidup", 8.5, 3.6, 5.5, 4),
        r("makan", "Ruang makan", "Dining room", "hidup", 8.5, 7.6, 5.5, 3.6),
        r("kt-tamu", "Kamar tidur tamu", "Guest bedroom", "tidur", 0, 9, 4.6, 3.6),
        r("km", "Kamar mandi", "Bathroom", "basah", 4.6, 9, 3.9, 2.2),
        r("foyer", "Foyer", "Foyer", "hidup", 4.6, 11.2, 3.9, 1.8),
        sudut,
        r("teras", "Teras masuk", "Entry porch", "luar", 4.6, 13, 3.9, 2.6),
        r("carport", "Carport", "Carport", "carport", 8.5, 11.2, 5.5, 4.4),
      ],
    },
    {
      name: ATAS,
      w: 14,
      h: 10.2,
      rooms: [
        r("utama", "Kamar tidur utama", "Main bedroom", "tidur", 0, 0, 8.5, 5.2),
        r("balkon", "Balkon", "Balcony", "luar", 8.5, 0, 5.5, 2),
        r("km-utama", "KM utama dan ruang ganti", "En-suite and dressing", "basah", 8.5, 2, 5.5, 3.2),
        ...deretKamar(unit.kt - 2, 2, 0, 5.2, 14, 5),
      ],
    },
  ];
}

const DALAM: PlanKind[] = ["hidup", "tidur", "basah"];

/** Luas ruang dalam sebuah denah, sebelum diskalakan. */
const luasDalam = (lantai: Floor[]) => lantai.flatMap((floor) => floor.rooms).filter((room) => DALAM.includes(room.jenis)).reduce((total, room) => total + room.w * room.h, 0);

const bulat = (nilai: number) => Math.round(nilai * 100) / 100;

/**
 * Denah ilustrasi sebuah tipe. Susunan ruang datang dari empat pola dasar, lalu
 * diskalakan supaya luas ruang dalamnya sesuai luas bangunan tipe tersebut.
 */
export function denah(unit: Unit): Floor[] {
  const dasar = unit.denah === "satu-lantai" ? satuLantai() : unit.denah === "kompak" ? kompak() : unit.denah === "keluarga" ? keluarga(unit) : villa(unit);
  // Dinding, tangga, dan sirkulasi memakan sekitar 10% luas bangunan.
  const skala = Math.sqrt((unit.lb * 0.9) / luasDalam(dasar));
  return dasar.map((floor) => ({
    name: floor.name,
    w: bulat(floor.w * skala),
    h: bulat(floor.h * skala),
    rooms: floor.rooms.map((room) => ({
      ...room,
      x: bulat((unit.cermin ? floor.w - room.x - room.w : room.x) * skala),
      y: bulat(room.y * skala),
      w: bulat(room.w * skala),
      h: bulat(room.h * skala),
    })),
  }));
}

/** Ukuran sebuah ruang (lebar, panjang) dalam meter, dibulatkan ke 0,1. */
export function ukuranRuang(unit: Unit, key: string): [number, number] | null {
  const room = denah(unit).flatMap((floor) => floor.rooms).find((item) => item.key === key);
  if (!room) return null;
  const sisi = [Math.round(room.w * 10) / 10, Math.round(room.h * 10) / 10].sort((a, b) => a - b);
  return [sisi[0], sisi[1]];
}
