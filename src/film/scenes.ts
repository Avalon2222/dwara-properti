import { tx } from "../lib/types.ts";
import type { Text } from "../lib/types.ts";
import type { SceneDef, Via } from "./timeline.ts";

export type SceneRoom = { key: string; via: Via; title: Text; note: Text; size: string };
export type FilmScene = Omit<SceneDef, "rooms"> & {
  estate: string;
  unit: string;
  tone: "paper" | "ink";
  /** Perumahan di tiap ubin, untuk label di tembok. */
  tileEstates: string[];
  doorHint: Text;
  rooms: SceneRoom[];
};

export const heroScene: FilmScene = {
  id: "kayana",
  estate: "kayana-terrace",
  unit: "kayana-teras",
  tone: "paper",
  cols: 2,
  rows: 3,
  tiles: ["kayana-teras-ext", "sagara-9-ext", "lembayung-senja-ext", "navara-nava-ext", "arunya-arun-ext", "samara-tepian-ext"],
  tileEstates: ["kayana-terrace", "sagara-villas", "lembayung-dago", "navara-park", "arunya-hills", "samara-lakeside"],
  tile: 0,
  door: { kind: "swing", hinge: 1 },
  doorHint: tx("Teruskan gulir. Pintunya terbuka.", "Keep scrolling. The door opens."),
  back: true,
  rooms: [
    { key: "kayana-teras-keluarga", via: "pan", title: tx("Ruang keluarga", "Living room"), note: tx("Plafon tinggi, jendela setinggi dinding, terang sepanjang hari.", "A high ceiling and wall-height windows, bright all day."), size: "keluarga" },
    { key: "kayana-teras-dapur", via: "pan", title: tx("Dapur", "Kitchen"), note: tx("Island 2,4 meter dan kabinet sampai plafon.", "A 2.4-metre island and full-height cabinets."), size: "dapur" },
    { key: "kayana-teras-tidur", via: "pan", title: tx("Kamar tidur utama", "Main bedroom"), note: tx("Menghadap taman belakang, kamar mandi di dalam.", "Faces the back garden, with an en-suite."), size: "utama" },
  ],
};

export const sagaraScene: FilmScene = {
  id: "sagara",
  estate: "sagara-villas",
  unit: "sagara-9",
  tone: "paper",
  cols: 1,
  rows: 1,
  tiles: ["sagara-9-ext"],
  tileEstates: ["sagara-villas"],
  tile: 0,
  door: { kind: "slide", hinge: 0 },
  doorHint: tx("Teruskan gulir. Pintu kacanya bergeser.", "Keep scrolling. The glass door slides open."),
  back: false,
  rooms: [
    { key: "sagara-9-keluarga", via: "pan", title: tx("Ruang keluarga", "Living room"), note: tx("Pintu geser selebar ruangan, langsung ke dek dan kolam.", "Room-wide sliding doors, straight onto the deck and pool."), size: "keluarga" },
    { key: "sagara-9-dapur", via: "pan", title: tx("Dapur", "Kitchen"), note: tx("Island marmer dengan oven tanam ganda.", "A marble island with twin built-in ovens."), size: "dapur" },
    { key: "sagara-9-tidur", via: "rise", title: tx("Kamar tidur utama, lantai dua", "Main bedroom, upper floor"), note: tx("Balkon dan pintu lipat kaca menghadap taman.", "A balcony and folding glass doors over the garden."), size: "utama" },
  ],
};

export const lembayungScene: FilmScene = {
  id: "lembayung",
  estate: "lembayung-dago",
  unit: "lembayung-senja",
  tone: "ink",
  cols: 1,
  rows: 1,
  tiles: ["lembayung-senja-ext"],
  tileEstates: ["lembayung-dago"],
  tile: 0,
  approach: { key: "lembayung-senja-pintu", anchor: [0.36, 0.56] },
  door: { kind: "glow", hinge: 0 },
  doorHint: tx("Teruskan gulir. Lampunya sudah menyala.", "Keep scrolling. The lights are already on."),
  back: false,
  rooms: [
    { key: "lembayung-senja-keluarga", via: "pan", title: tx("Ruang keluarga", "Living room"), note: tx("Dinding kayu, bangku jendela, dan pintu geser ke teras.", "A timber wall, a window bench, and sliding doors to the terrace."), size: "keluarga" },
    { key: "lembayung-senja-makan", via: "pan", title: tx("Ruang makan", "Dining room"), note: tx("Meja delapan kursi di bawah tangga baja terbuka.", "An eight-seat table beneath the open steel stair."), size: "makan" },
    { key: "lembayung-senja-tidur", via: "rise", title: tx("Kamar tidur utama, lantai dua", "Main bedroom, upper floor"), note: tx("Pintu lipat ke balkon, menghadap lembah.", "Folding doors to the balcony, facing the valley."), size: "utama" },
  ],
};
