import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import aset from "../src/film/aset.json" with { type: "json" };
import { cellSize, gridForTile, mixRect, smooth, tileRect } from "../src/film/layout.ts";
import { heroScene, lembayungScene, sagaraScene } from "../src/film/scenes.ts";
import { MODE, shot } from "../src/film/shot.ts";
import { at, build, CAP, captionAt, progressOf } from "../src/film/timeline.ts";

const scenes = [heroScene, sagaraScene, lembayungScene];
const view = { w: 1440, h: 800 };

test("ubin yang diperbesar tepat memenuhi layar", () => {
  const grid = { cols: 3, rows: 2, gapX: 0.02, gapY: 0.03 };
  for (let index = 0; index < 6; index++) {
    const ubin = tileRect(gridForTile(view, grid, index), grid, index);
    assert.ok(Math.abs(ubin.x) < 1e-6 && Math.abs(ubin.y) < 1e-6 && Math.abs(ubin.w - view.w) < 1e-6 && Math.abs(ubin.h - view.h) < 1e-6, `ubin ${index}`);
  }
  const [cw, ch] = cellSize(grid);
  assert.ok(Math.abs(cw * 3 + 0.02 * 2 - 1) < 1e-9 && Math.abs(ch * 2 + 0.03 - 1) < 1e-9);
  assert.deepEqual(mixRect({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 20, w: 30, h: 40 }, 0.5), { x: 5, y: 10, w: 20, h: 25 });
  assert.equal(smooth(0.2, 0.4, 0.1), 0);
  assert.equal(smooth(0.2, 0.4, 0.5), 1);
});

test("alur tiap adegan bersambung dari 0 sampai 1", () => {
  for (const scene of scenes) {
    const timeline = build(scene);
    assert.equal(timeline.segs[0].from, 0);
    assert.ok(Math.abs(timeline.segs.at(-1)!.to - 1) < 1e-9);
    for (let i = 1; i < timeline.segs.length; i++) assert.ok(Math.abs(timeline.segs[i].from - timeline.segs[i - 1].to) < 1e-9, `${scene.id}: bagian ${i} menyambung`);
    assert.equal(timeline.rooms, scene.rooms.length);
    assert.equal(timeline.photos.length, 1 + (scene.approach ? 1 : 0) + scene.rooms.length);
    assert.equal(timeline.windows.length, timeline.photos.length);
    assert.equal(timeline.segs.filter((seg) => seg.kind === "door").length, 1);
    assert.equal(timeline.segs.filter((seg) => seg.kind === "room").length, scene.rooms.length);
    assert.equal(at(timeline, -1).index, 0);
    assert.equal(at(timeline, 2).index, timeline.segs.length - 1);
  }
});

test("keterangan muncul berurutan: pembuka, tampak luar, tiap ruang, penutup", () => {
  for (const scene of scenes) {
    const timeline = build(scene);
    assert.equal(captionAt(timeline, at(timeline, 0)), CAP.intro);
    assert.equal(captionAt(timeline, at(timeline, progressOf(timeline, "ext"))), CAP.ext);
    scene.rooms.forEach((_, index) => assert.equal(captionAt(timeline, at(timeline, progressOf(timeline, "room", index))), CAP.room + index, `${scene.id}: ruang ${index}`));
    assert.equal(captionAt(timeline, at(timeline, 1)), CAP.end);
  }
});

test("gambar yang dihitung selalu sah di sepanjang gulir", () => {
  const rest = { x: 700, y: 160, w: 680, h: 560 };
  for (const scene of scenes) {
    const timeline = build(scene);
    const grid = { cols: scene.cols, rows: scene.rows, gapX: 0.02, gapY: 0.03 };
    for (let i = 0; i <= 400; i++) {
      const hasil = shot(timeline, scene, i / 400, view, rest, grid);
      for (const [nama, nilai] of Object.entries(hasil)) if (typeof nilai === "number") assert.ok(Number.isFinite(nilai), `${scene.id} ${i}: ${nama}`);
      assert.ok(hasil.a >= 0 && hasil.a < timeline.photos.length && hasil.b >= 0 && hasil.b < timeline.photos.length);
      for (const nama of ["t", "over", "lead", "tail", "labels", "full", "round"] as const) assert.ok(hasil[nama] >= -1e-9 && hasil[nama] <= 1 + 1e-9, `${scene.id} ${i}: ${nama}=${hasil[nama]}`);
      assert.ok(hasil.rect.w > 0 && hasil.rect.h > 0);
    }
    const awal = shot(timeline, scene, 0, view, rest, grid);
    assert.equal(awal.mode, MODE.grid);
    assert.deepEqual(awal.rect, rest);
    assert.equal(awal.lead, 1);
    const pintu = shot(timeline, scene, progressOf(timeline, "door"), view, rest, grid);
    assert.equal(pintu.mode, MODE.door);
    assert.equal(pintu.full, 1);
    const akhir = shot(timeline, scene, 1, view, rest, grid);
    assert.equal(akhir.mode, MODE.grid);
    assert.equal(akhir.tail, 1);
  }
});

test("setiap foto adegan punya berkas untuk layar lebar dan tegak", () => {
  const daftar = aset as Record<string, { w?: unknown; t?: unknown }>;
  for (const scene of scenes) {
    // Foto yang dilewati tur butuh ukuran besar. Ubin lain cukup ukuran kecil.
    const tur = new Set([scene.tiles[scene.tile], ...(scene.approach ? [scene.approach.key] : []), ...scene.rooms.map((room) => room.key)]);
    for (const key of new Set([...scene.tiles, ...tur])) {
      assert.ok(daftar[key]?.w && daftar[key]?.t, `${key} ada di aset.json`);
      for (const akhiran of tur.has(key) ? ["w", "ws", "t", "ts"] : ["ws", "ts"]) assert.ok(existsSync(`public/foto/${key}-${akhiran}.webp`), `public/foto/${key}-${akhiran}.webp`);
    }
    assert.equal(scene.tiles.length, scene.cols * scene.rows);
    assert.equal(scene.tileEstates.length, scene.tiles.length);
  }
});
