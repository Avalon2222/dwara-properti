export type Lang = "id" | "en";
export type Text = { id: string; en: string };

/** Menulis teks dua bahasa dengan ringkas. */
export const tx = (id: string, en: string): Text => ({ id, en });

export type CityId = "bekasi" | "tangsel" | "bandung" | "depok" | "bogor" | "jaktim";
export type UnitStatus = "siap-huni" | "indent";
export type RoomKind = "keluarga" | "dapur" | "makan" | "tidur" | "mandi" | "teras" | "luar";
export type FacilityId =
  | "keamanan"
  | "clubhouse"
  | "kolam"
  | "gym"
  | "taman"
  | "bermain"
  | "jogging"
  | "musala"
  | "danau"
  | "smart"
  | "kafe"
  | "coworking"
  | "listrik-bawah"
  | "ev";

export type Access = { label: Text; menit: number; km: number };
export type Progress = { label: Text; persen: number };

export type Estate = {
  slug: string;
  name: string;
  area: Text;
  city: CityId;
  tagline: Text;
  about: Text;
  developer: string;
  luasHa: number;
  totalUnit: number;
  sejak: number;
  cover: string;
  gallery: { foto: string; caption: Text }[];
  facilities: FacilityId[];
  access: Access[];
  progress: Progress[];
  promo: Text;
  elevasi?: number;
};

export type Room = { kind: RoomKind; foto: string; name: Text; note: Text };

export type Unit = {
  slug: string;
  estate: string;
  name: string;
  /** Harga dalam juta rupiah, sudah termasuk PPN. */
  harga: number;
  lt: number;
  lb: number;
  lantai: number;
  kt: number;
  /** Kamar tambahan (ruang kerja atau kamar ART). */
  ktPlus: number;
  km: number;
  carport: number;
  daya: number;
  status: UnitStatus;
  /** Lama pembangunan untuk unit indent, dalam bulan. */
  indentBulan: number;
  hadap: Text;
  kolam: boolean;
  ext: string;
  rooms: Room[];
  ringkas: Text;
  unggulan: Text[];
  denah: "satu-lantai" | "kompak" | "keluarga" | "villa";
  cermin?: boolean;
};
