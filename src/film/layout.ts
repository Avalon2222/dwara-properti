export type Rect = { x: number; y: number; w: number; h: number };
export type Grid = { cols: number; rows: number; gapX: number; gapY: number };

/** Ukuran satu ubin sebagai bagian dari ukuran kisi (0..1). */
export function cellSize(grid: Grid): [number, number] {
  return [(1 - grid.gapX * (grid.cols - 1)) / grid.cols, (1 - grid.gapY * (grid.rows - 1)) / grid.rows];
}

/** Kotak sebuah ubin di layar, untuk kisi yang menempati `rect`. */
export function tileRect(rect: Rect, grid: Grid, index: number): Rect {
  const [cw, ch] = cellSize(grid);
  const col = index % grid.cols;
  const row = Math.floor(index / grid.cols);
  return { x: rect.x + col * (cw + grid.gapX) * rect.w, y: rect.y + row * (ch + grid.gapY) * rect.h, w: cw * rect.w, h: ch * rect.h };
}

/** Kotak kisi yang membuat ubin `index` tepat memenuhi layar. */
export function gridForTile(view: { w: number; h: number }, grid: Grid, index: number): Rect {
  const [cw, ch] = cellSize(grid);
  const col = index % grid.cols;
  const row = Math.floor(index / grid.cols);
  const w = view.w / cw;
  const h = view.h / ch;
  return { x: -col * (cw + grid.gapX) * w, y: -row * (ch + grid.gapY) * h, w, h };
}

export function mixRect(a: Rect, b: Rect, t: number): Rect {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t };
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
export const smooth = (a: number, b: number, value: number) => ease((value - a) / (b - a));
