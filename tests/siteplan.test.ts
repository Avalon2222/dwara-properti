import assert from "node:assert/strict";
import { test } from "node:test";
import { estates } from "../src/content/estates.ts";
import { units, unitsOf } from "../src/content/units.ts";
import { lotById, lotTermurah, PREMI, sitePlan, stokEstate, stokUnit } from "../src/lib/siteplan.ts";

test("setiap perumahan punya site plan dengan kavling yang tidak tumpang tindih", () => {
  for (const estate of estates) {
    const plan = sitePlan(estate.slug);
    assert.ok(plan, estate.slug);
    assert.equal(new Set(plan.lots.map((lot) => lot.id)).size, plan.lots.length, `${estate.slug}: nomor kavling unik`);
    for (const lot of plan.lots) {
      assert.ok(lot.x >= 0 && lot.y >= 0 && lot.x + lot.w <= plan.lebar && lot.y + lot.h <= plan.tinggi, `${estate.slug} ${lot.id} di dalam gambar`);
      assert.ok(unitsOf(estate.slug).some((unit) => unit.slug === lot.unit), `${estate.slug} ${lot.id} memakai tipe milik perumahannya`);
    }
    for (let i = 0; i < plan.lots.length; i++) {
      for (let j = i + 1; j < plan.lots.length; j++) {
        const a = plan.lots[i];
        const b = plan.lots[j];
        const tumpang = a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
        assert.ok(!tumpang, `${estate.slug}: ${a.id} menimpa ${b.id}`);
      }
    }
  }
  assert.equal(sitePlan("tidak-ada"), null);
});

test("site plan selalu sama setiap kali dibuat", () => {
  assert.deepEqual(sitePlan("sagara-villas"), sitePlan("sagara-villas"));
});

test("setiap tipe masih punya kavling tersedia dan stoknya cocok", () => {
  for (const unit of units) {
    const stok = stokUnit(unit.slug);
    assert.ok(stok.tersedia >= 3, `${unit.slug}: paling sedikit 3 kavling tersedia`);
    assert.equal(stok.tersedia + stok.dipesan + stok.terjual, stok.total);
  }
  for (const estate of estates) {
    const jumlah = unitsOf(estate.slug).reduce((total, unit) => total + stokUnit(unit.slug).total, 0);
    assert.equal(stokEstate(estate.slug).total, jumlah);
  }
});

test("harga kavling mengikuti harga tipe ditambah premi posisi", () => {
  for (const estate of estates) {
    for (const lot of sitePlan(estate.slug)!.lots) {
      const unit = units.find((item) => item.slug === lot.unit)!;
      const premi = (lot.hook ? PREMI.hook : 0) + (lot.tepi ? PREMI.tepi : 0);
      assert.ok(Math.abs(lot.harga - unit.harga * (1 + premi)) <= 5, `${lot.id}: ${lot.harga}`);
      assert.equal(lot.lt, Math.round(unit.lt * (lot.hook ? 1.15 : 1)));
    }
  }
});

test("kavling termurah adalah kavling yang tersedia", () => {
  for (const unit of units) {
    const lot = lotTermurah(unit.slug);
    assert.ok(lot && lot.status === "tersedia" && lot.unit === unit.slug);
    assert.equal(lotById(unit.estate, lot.id.toLowerCase())?.id, lot.id);
  }
});
