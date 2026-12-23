import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { cities, estates, facilities } from "../src/content/estates.ts";
import { faq } from "../src/content/faq.ts";
import foto from "../src/content/foto.json" with { type: "json" };
import { agents, steps, voices } from "../src/content/people.ts";
import { site } from "../src/content/site.ts";
import { units, unitsOf } from "../src/content/units.ts";
import type { Text } from "../src/lib/types.ts";

const ukuran = foto as Record<string, number[]>;
const lengkap = (teks: Text, di: string) => assert.ok(teks.id.trim().length > 1 && teks.en.trim().length > 1, `${di}: teks dua bahasa`);

function adaFoto(kunci: string, di: string) {
  assert.ok(ukuran[kunci], `${di}: ${kunci} tercatat di foto.json`);
  for (const lebar of [720, 1440]) assert.ok(existsSync(`public/foto/${kunci}-${lebar}.webp`), `${di}: public/foto/${kunci}-${lebar}.webp`);
}

test("setiap perumahan lengkap dan fotonya ada", () => {
  assert.equal(new Set(estates.map((estate) => estate.slug)).size, estates.length);
  for (const estate of estates) {
    assert.ok(cities[estate.city], estate.slug);
    assert.ok(unitsOf(estate.slug).length >= 2, `${estate.slug}: paling sedikit dua tipe`);
    for (const teks of [estate.area, estate.tagline, estate.about, estate.promo]) lengkap(teks, estate.slug);
    adaFoto(estate.cover, estate.slug);
    assert.ok(estate.gallery.length >= 3, `${estate.slug}: galeri`);
    for (const item of estate.gallery) {
      adaFoto(item.foto, estate.slug);
      lengkap(item.caption, `${estate.slug} galeri`);
    }
    for (const kunci of estate.facilities) assert.ok(facilities[kunci], `${estate.slug}: fasilitas ${kunci}`);
    assert.ok(estate.access.length >= 4 && estate.access.every((item) => item.menit > 0 && item.km > 0));
    assert.ok(estate.progress.every((item) => item.persen >= 0 && item.persen <= 100));
  }
});

test("setiap tipe lengkap, masuk akal, dan fotonya ada", () => {
  assert.equal(new Set(units.map((unit) => unit.slug)).size, units.length);
  for (const unit of units) {
    assert.ok(estates.some((estate) => estate.slug === unit.estate), unit.slug);
    assert.ok(unit.harga >= 500 && unit.harga <= 20_000, `${unit.slug}: harga dalam juta`);
    assert.ok(unit.lt >= 60 && unit.lb >= 60 && unit.kt >= 2 && unit.km >= 1 && unit.lantai >= 1 && unit.lantai <= 2);
    assert.equal(unit.status === "indent", unit.indentBulan > 0, `${unit.slug}: lama indent`);
    const perMeter = (unit.harga * 1e6) / unit.lb;
    assert.ok(perMeter > 8e6 && perMeter < 45e6, `${unit.slug}: harga per m² bangunan ${Math.round(perMeter / 1e6)} juta`);
    adaFoto(unit.ext, unit.slug);
    assert.ok(unit.rooms.length >= 3, `${unit.slug}: paling sedikit tiga foto interior`);
    assert.equal(new Set(unit.rooms.map((room) => room.foto)).size, unit.rooms.length, `${unit.slug}: foto ruang tidak berulang`);
    for (const room of unit.rooms) {
      adaFoto(room.foto, unit.slug);
      lengkap(room.name, unit.slug);
      lengkap(room.note, unit.slug);
    }
    lengkap(unit.ringkas, unit.slug);
    lengkap(unit.hadap, unit.slug);
    assert.ok(unit.unggulan.length >= 2);
    unit.unggulan.forEach((teks) => lengkap(teks, unit.slug));
  }
});

test("satu foto interior hanya dipakai satu tipe", () => {
  const pemakai = new Map<string, string>();
  for (const unit of units) {
    for (const kunci of [unit.ext, ...unit.rooms.map((room) => room.foto)]) {
      assert.ok(!pemakai.has(kunci) || pemakai.get(kunci) === unit.slug, `${kunci} dipakai ${pemakai.get(kunci)} dan ${unit.slug}`);
      pemakai.set(kunci, unit.slug);
    }
  }
});

test("tidak ada berkas foto yang menganggur", () => {
  const dipakai = new Set(Object.keys(ukuran));
  for (const berkas of readdirSync("public/foto")) {
    const kunci = berkas.replace(/-(720|1440|w|ws|t|ts)\.webp$/, "");
    assert.ok(dipakai.has(kunci), `public/foto/${berkas} tidak tercatat di foto.json`);
  }
});

test("tanya jawab, cerita, agen, dan langkah beli terisi dua bahasa", () => {
  assert.equal(new Set(faq.map((item) => item.id)).size, faq.length);
  for (const item of faq) {
    lengkap(item.q, item.id);
    lengkap(item.a, item.id);
    assert.ok(item.kata.length >= 3 && item.kata.every((kata) => kata === kata.toLowerCase()), `${item.id}: kata kunci huruf kecil`);
  }
  assert.ok(voices.length >= 3 && agents.length >= 2 && steps.length >= 4);
});

test("selama masih proyek konsep, tidak ada kontak sungguhan", () => {
  assert.equal(site.official, false);
  assert.equal(site.contact.whatsapp, "");
  assert.match(site.contact.email, /\.example$/);
});

test("teks situs tidak memakai bahasa gaul", () => {
  const berkas = ["src/content/estates.ts", "src/content/units.ts", "src/content/faq.ts", "src/content/people.ts"];
  for (const jalur of berkas) assert.doesNotMatch(readFileSync(jalur, "utf8"), /\b(gw|gue|lu|elo|nggak|gak|banget|dong|sih)\b/i, jalur);
});
