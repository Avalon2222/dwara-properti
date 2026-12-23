import { clamp01 } from "./layout.ts";

export type DoorKind = "swing" | "slide" | "glow";
export type Via = "pan" | "rise";
export type SegKind = "intro" | "ext" | "dolly" | "ext2" | "door" | "room" | "pan" | "rise" | "out" | "end";

export type SceneDef = {
  id: string;
  cols: number;
  rows: number;
  /** Kunci foto tiap ubin. */
  tiles: string[];
  /** Ubin yang dimasuki tur. */
  tile: number;
  /** Foto dekat pintu, kalau pintunya tidak terlihat jelas di foto ubin. */
  approach?: { key: string; anchor: [number, number] };
  door: { kind: DoorKind; hinge: 0 | 1 };
  /** Ruang yang dilewati. Ruang pertama dimasuki lewat pintu. */
  rooms: { key: string; via: Via }[];
  /** Saat keluar, ubin kembali memperlihatkan foto luar. */
  back: boolean;
};

export type Seg = { kind: SegKind; from: number; to: number; a: number; b: number };

export type Timeline = {
  segs: Seg[];
  /** Panjang gulir dalam satuan tinggi layar. */
  length: number;
  /** Kunci foto: [luar, dekat pintu (opsional), ...ruang]. */
  photos: string[];
  /** Rentang progres saat tiap foto terlihat. */
  windows: [number, number][];
  rooms: number;
};

/** Bobot tiap bagian, dalam satuan tinggi layar. */
export const WEIGHT: Record<SegKind, number> = { intro: 0.85, ext: 0.3, dolly: 0.7, ext2: 0.2, door: 1.0, room: 0.36, pan: 0.62, rise: 0.62, out: 0.8, end: 0.22 };

/** Keterangan yang tampil: 0 pembuka, 1 tampak luar, 2+n ruang ke-n, 99 penutup, -1 kosong. */
export const CAP = { none: -1, intro: 0, ext: 1, room: 2, end: 99 };

export function build(def: SceneDef): Timeline {
  const photos = [def.tiles[def.tile], ...(def.approach ? [def.approach.key] : []), ...def.rooms.map((room) => room.key)];
  const first = def.approach ? 2 : 1;
  const plan: { kind: SegKind; a: number; b: number }[] = [
    { kind: "intro", a: 0, b: 0 },
    { kind: "ext", a: 0, b: 0 },
  ];
  if (def.approach) plan.push({ kind: "dolly", a: 0, b: 1 }, { kind: "ext2", a: 1, b: 1 });
  plan.push({ kind: "door", a: first - 1, b: first }, { kind: "room", a: first, b: first });
  for (let i = 1; i < def.rooms.length; i++) plan.push({ kind: def.rooms[i].via, a: first + i - 1, b: first + i }, { kind: "room", a: first + i, b: first + i });
  plan.push({ kind: "out", a: 0, b: first + def.rooms.length - 1 }, { kind: "end", a: 0, b: first + def.rooms.length - 1 });

  const length = plan.reduce((sum, item) => sum + WEIGHT[item.kind], 0);
  let at = 0;
  const segs = plan.map((item) => {
    const from = at / length;
    at += WEIGHT[item.kind];
    return { ...item, from, to: at / length };
  });
  segs[segs.length - 1].to = 1;

  const windows = photos.map((_, index): [number, number] => {
    const seen = segs.filter((seg) => seg.a === index || seg.b === index);
    // Foto luar terlihat dari awal sampai pintu, lalu muncul lagi di ubin saat keluar.
    const use = index === 0 ? seen.filter((seg) => seg.kind !== "out" && seg.kind !== "end") : seen;
    return [use[0].from, use[use.length - 1].to];
  });
  return { segs, length, photos, windows, rooms: def.rooms.length };
}

export type Moment = { seg: Seg; index: number; t: number };

export function at(timeline: Timeline, progress: number): Moment {
  const p = clamp01(progress);
  let index = timeline.segs.findIndex((seg) => p < seg.to);
  if (index < 0) index = timeline.segs.length - 1;
  const seg = timeline.segs[index];
  return { seg, index, t: seg.to > seg.from ? clamp01((p - seg.from) / (seg.to - seg.from)) : 1 };
}

/** Zoom pelan selama sebuah foto terlihat, supaya gambar tidak pernah diam total. */
export function zoomOf(timeline: Timeline, photo: number, progress: number): number {
  const [from, to] = timeline.windows[photo];
  return 1.05 + 0.075 * clamp01((progress - from) / Math.max(1e-6, to - from));
}

/** Keterangan yang tampil pada sebuah momen. */
export function captionAt(timeline: Timeline, moment: Moment): number {
  const { seg, t } = moment;
  const firstRoom = timeline.photos.length - timeline.rooms;
  const room = (photo: number) => CAP.room + (photo - firstRoom);
  switch (seg.kind) {
    case "intro":
      return t < 0.42 ? CAP.intro : t > 0.74 ? CAP.ext : CAP.none;
    case "ext":
    case "dolly":
    case "ext2":
      return CAP.ext;
    case "door":
      return t < 0.3 ? CAP.ext : t > 0.8 ? room(seg.b) : CAP.none;
    case "room":
      return room(seg.a);
    case "pan":
    case "rise":
      return t < 0.28 ? room(seg.a) : t > 0.72 ? room(seg.b) : CAP.none;
    case "out":
      return t < 0.2 ? room(seg.b) : t > 0.7 ? CAP.end : CAP.none;
    default:
      return CAP.end;
  }
}

/** Progres di tengah bagian tertentu, untuk tombol loncat dan pengujian. */
export function progressOf(timeline: Timeline, kind: SegKind, nth = 0, t = 0.5): number {
  const seg = timeline.segs.filter((item) => item.kind === kind)[nth];
  return seg ? seg.from + (seg.to - seg.from) * t : 0;
}
