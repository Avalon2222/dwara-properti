import assert from "node:assert/strict";
import { test } from "node:test";
import { estates } from "../src/content/estates.ts";
import { units } from "../src/content/units.ts";
import { bacaFilter, cari, filterKosong, jumlahAktif, tulisFilter } from "../src/lib/search.ts";

test("filter kosong menampilkan semua tipe dari yang termurah", () => {
  const hasil = cari(filterKosong);
  assert.equal(hasil.length, units.length);
  for (let i = 1; i < hasil.length; i++) assert.ok(hasil[i].harga >= hasil[i - 1].harga);
});

test("setiap syarat benar-benar menyaring", () => {
  assert.ok(cari({ ...filterKosong, maks: 3000 }).every((unit) => unit.harga <= 3000));
  assert.ok(cari({ ...filterKosong, kt: 4 }).every((unit) => unit.kt >= 4));
  assert.ok(cari({ ...filterKosong, kolam: true }).every((unit) => unit.kolam));
  assert.ok(cari({ ...filterKosong, lantai: 1 }).every((unit) => unit.lantai === 1));
  assert.ok(cari({ ...filterKosong, status: "siap-huni" }).every((unit) => unit.status === "siap-huni"));
  assert.ok(cari({ ...filterKosong, kota: "bandung" }).every((unit) => estates.find((estate) => estate.slug === unit.estate)!.city === "bandung"));
  assert.ok(cari({ ...filterKosong, kota: "bandung" }).length > 0);
  assert.equal(cari({ ...filterKosong, maks: 100 }).length, 0);
});

test("kata kunci dicari di nama tipe, perumahan, dan kawasan", () => {
  assert.deepEqual(cari({ ...filterKosong, q: "sagara 12" }).map((unit) => unit.slug), ["sagara-12"]);
  assert.ok(cari({ ...filterKosong, q: "cibubur" }).every((unit) => unit.estate === "samara-lakeside"));
  assert.equal(cari({ ...filterKosong, q: "tidak-ada-kata-ini" }).length, 0);
});

test("urutan lain bekerja", () => {
  const mahal = cari({ ...filterKosong, urut: "harga-turun" });
  for (let i = 1; i < mahal.length; i++) assert.ok(mahal[i].harga <= mahal[i - 1].harga);
  const luas = cari({ ...filterKosong, urut: "luas" });
  for (let i = 1; i < luas.length; i++) assert.ok(luas[i].lt <= luas[i - 1].lt);
});

test("filter bolak-balik lewat alamat tanpa berubah", () => {
  const filter = { ...filterKosong, kota: "tangsel" as const, maks: 8000, kt: 4, status: "indent" as const, lantai: 2, kolam: true, q: "sagara", urut: "luas" as const };
  assert.deepEqual(bacaFilter(new URLSearchParams(tulisFilter(filter))), filter);
  assert.equal(tulisFilter(filterKosong), "");
  assert.equal(jumlahAktif(filter), 7);
});

test("parameter alamat yang ngawur diabaikan", () => {
  const filter = bacaFilter(new URLSearchParams("kota=mars&maks=abc&kt=99&status=x&lantai=-1&urut=acak&perumahan=tidak-ada"));
  assert.deepEqual(filter, filterKosong);
});
