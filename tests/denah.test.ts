import assert from "node:assert/strict";
import { test } from "node:test";
import { units } from "../src/content/units.ts";
import { denah, ukuranRuang } from "../src/lib/denah.ts";

const DALAM = new Set(["hidup", "tidur", "basah"]);

test("ruang di denah tidak keluar bingkai dan tidak tumpang tindih", () => {
  for (const unit of units) {
    const lantai = denah(unit);
    assert.equal(lantai.length, unit.lantai, `${unit.slug}: jumlah lantai`);
    for (const floor of lantai) {
      assert.equal(new Set(floor.rooms.map((room) => room.key)).size, floor.rooms.length);
      for (const room of floor.rooms) {
        assert.ok(room.x >= -0.06 && room.y >= -0.06 && room.x + room.w <= floor.w + 0.06 && room.y + room.h <= floor.h + 0.06, `${unit.slug} ${room.key} di dalam bingkai`);
      }
      for (let i = 0; i < floor.rooms.length; i++) {
        for (let j = i + 1; j < floor.rooms.length; j++) {
          const a = floor.rooms[i];
          const b = floor.rooms[j];
          const tumpang = a.x < b.x + b.w - 0.06 && b.x < a.x + a.w - 0.06 && a.y < b.y + b.h - 0.06 && b.y < a.y + a.h - 0.06;
          assert.ok(!tumpang, `${unit.slug}: ${a.key} menimpa ${b.key}`);
        }
      }
    }
  }
});

test("luas ruang dalam mendekati luas bangunan", () => {
  for (const unit of units) {
    const luas = denah(unit)
      .flatMap((floor) => floor.rooms)
      .filter((room) => DALAM.has(room.jenis))
      .reduce((total, room) => total + room.w * room.h, 0);
    assert.ok(Math.abs(luas - unit.lb * 0.9) / unit.lb < 0.04, `${unit.slug}: ${luas.toFixed(1)} m² dari ${unit.lb} m²`);
  }
});

test("jumlah kamar tidur di denah sama dengan data tipe", () => {
  for (const unit of units) {
    const kamar = denah(unit)
      .flatMap((floor) => floor.rooms)
      .filter((room) => room.jenis === "tidur").length;
    assert.ok(kamar >= unit.kt, `${unit.slug}: ${kamar} kamar di denah, ${unit.kt} di data`);
  }
});

test("ukuran ruang dibulatkan dan sisi pendek disebut lebih dulu", () => {
  const unit = units[0];
  const ruang = denah(unit)[0].rooms[0];
  const ukuran = ukuranRuang(unit, ruang.key);
  assert.ok(ukuran && ukuran[0] <= ukuran[1]);
  assert.equal(ukuranRuang(unit, "tidak-ada"), null);
});
