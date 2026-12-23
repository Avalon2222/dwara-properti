import { ease, gridForTile, mixRect, smooth } from "./layout.ts";
import type { Grid, Rect } from "./layout.ts";
import { at, captionAt, zoomOf } from "./timeline.ts";
import type { SceneDef, Timeline } from "./timeline.ts";

export const MODE = { grid: 0, single: 1, door: 2, pan: 3, rise: 4, dolly: 5 } as const;

/** Semua yang perlu diketahui untuk menggambar satu posisi gulir. */
export type Shot = {
  mode: number;
  t: number;
  /** Indeks foto A dan B pada `timeline.photos`. */
  a: number;
  b: number;
  az: number;
  bz: number;
  rect: Rect;
  /** Kelengkungan sudut ubin, 0..1 dari nilai saat diam. */
  round: number;
  /** Seberapa jauh foto B menutup ubin aktif. */
  over: number;
  /** Ketampakan teks pembuka, teks penutup, dan label ubin. */
  lead: number;
  tail: number;
  labels: number;
  /** 1 saat gambar memenuhi layar. */
  full: number;
  cap: number;
};

export function shot(timeline: Timeline, def: SceneDef, progress: number, view: { w: number; h: number }, rest: Rect, grid: Grid): Shot {
  const moment = at(timeline, progress);
  const { seg, t } = moment;
  const last = timeline.photos.length - 1;
  const zoom = (photo: number) => zoomOf(timeline, photo, progress);
  const filled = gridForTile(view, grid, def.tile);
  const base: Shot = {
    mode: MODE.single,
    t,
    a: seg.a,
    b: seg.b,
    az: zoom(seg.a),
    bz: zoom(seg.b),
    rect: filled,
    round: 0,
    over: 0,
    lead: 0,
    tail: 0,
    labels: 0,
    full: 1,
    cap: captionAt(timeline, moment),
  };

  switch (seg.kind) {
    case "intro": {
      const e = ease(t);
      const lead = 1 - smooth(0, 0.3, t);
      return { ...base, mode: MODE.grid, rect: mixRect(rest, filled, e), round: 1 - e, lead, labels: lead, full: smooth(0.5, 0.92, t) };
    }
    case "dolly":
      return { ...base, mode: MODE.dolly };
    case "door":
      return { ...base, mode: MODE.door };
    case "pan":
      return { ...base, mode: MODE.pan };
    case "rise":
      return { ...base, mode: MODE.rise };
    case "out": {
      const e = ease(t);
      const tail = smooth(0.55, 0.95, t);
      return {
        ...base,
        mode: MODE.grid,
        a: 0,
        b: last,
        az: zoom(0),
        bz: zoom(last),
        rect: mixRect(filled, rest, e),
        round: e,
        over: def.back ? 1 - smooth(0.12, 0.62, t) : 1,
        tail,
        labels: tail,
        full: 1 - smooth(0.08, 0.5, t),
      };
    }
    case "end":
      return { ...base, mode: MODE.grid, a: 0, b: last, az: zoom(0), bz: zoom(last), rect: rest, round: 1, over: def.back ? 0 : 1, tail: 1, labels: 1, full: 0 };
    default:
      return base;
  }
}
