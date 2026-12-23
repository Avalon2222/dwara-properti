import assert from "node:assert/strict";
import { test } from "node:test";
import { kprDefault } from "../src/content/site.ts";
import { anuitas, BATAS, biayaAwal, kemampuan, NPOPTKP, rapikan, RASIO_CICILAN, simulasi, sisaPokok } from "../src/lib/kpr.ts";

test("anuitas cocok dengan rumus baku", () => {
  // Pinjaman 1 miliar, 12% per tahun, 10 tahun: cicilan baku 14.347.095.
  assert.equal(Math.round(anuitas(1_000_000_000, 12, 120)), 14_347_095);
  assert.equal(anuitas(120_000_000, 0, 120), 1_000_000);
  assert.equal(anuitas(0, 5, 120), 0);
});

test("sisa pokok habis di akhir tenor", () => {
  assert.ok(Math.abs(sisaPokok(800_000_000, 7.5, 180, 180)) < 1);
  assert.equal(sisaPokok(800_000_000, 7.5, 180, 0), 800_000_000);
  const tengah = sisaPokok(800_000_000, 7.5, 180, 90);
  assert.ok(tengah > 400_000_000 && tengah < 800_000_000, "setengah jalan, sisa pokok masih lebih dari separuh");
});

test("simulasi: uang muka, pokok, dan jadwal saling cocok", () => {
  const hasil = simulasi({ harga: 2_000_000_000, ...kprDefault });
  assert.equal(hasil.dp, 400_000_000);
  assert.equal(hasil.pokok, 1_600_000_000);
  assert.equal(hasil.jadwal.length, kprDefault.tenorTahun + 1);
  assert.equal(hasil.jadwal[0].sisa, 1_600_000_000);
  assert.ok(hasil.jadwal.at(-1)!.sisa < 1);
  for (let i = 1; i < hasil.jadwal.length; i++) assert.ok(hasil.jadwal[i].sisa < hasil.jadwal[i - 1].sisa, "sisa pokok selalu turun");
  assert.ok(hasil.cicilanFloating > hasil.cicilanFix, "bunga mengambang lebih tinggi dari bunga promo");
  assert.ok(Math.abs(hasil.totalBayar - hasil.pokok - hasil.totalBunga) < 1);
  assert.equal(hasil.gajiMinimal, hasil.cicilanFloating / RASIO_CICILAN);
});

test("bunga tetap sepanjang tenor tidak punya masa mengambang", () => {
  const hasil = simulasi({ harga: 1_000_000_000, dpPersen: 20, tenorTahun: 10, bungaFix: 6, tahunFix: 10, bungaFloating: 12 });
  assert.equal(hasil.cicilanFloating, hasil.cicilanFix);
  assert.equal(hasil.sisaSetelahFix, 0);
});

test("masukan di luar batas dijepit", () => {
  const rapi = rapikan({ harga: -5, dpPersen: 99, tenorTahun: 80, bungaFix: 0, tahunFix: 40, bungaFloating: 50 });
  assert.deepEqual(rapi, { harga: 0, dpPersen: BATAS.dpMax, tenorTahun: BATAS.tenorMax, bungaFix: BATAS.bungaMin, tahunFix: BATAS.tenorMax, bungaFloating: BATAS.bungaMax });
});

test("kemampuan adalah kebalikan dari cicilan", () => {
  const mampu = kemampuan(60_000_000, 5_000_000, 20, 15, 11);
  assert.equal(mampu.cicilanMaks, 15_000_000);
  assert.ok(Math.abs(anuitas(mampu.pokokMaks, 11, 180) - 15_000_000) < 1);
  assert.ok(Math.abs(mampu.hargaMaks * 0.8 - mampu.pokokMaks) < 1);
  assert.equal(kemampuan(9_000_000, 5_000_000, 20, 15, 11).cicilanMaks, 0);
});

test("biaya awal dijumlah dari komponennya", () => {
  const biaya = biayaAwal(2_000_000_000, 1_600_000_000);
  assert.equal(biaya.bphtb, (2_000_000_000 - NPOPTKP) * 0.05);
  assert.equal(biaya.total, biaya.bphtb + biaya.notaris + biaya.provisi + biaya.administrasi + biaya.asuransi);
  assert.equal(biayaAwal(2_000_000_000, 0).administrasi, 0, "tunai keras tidak kena biaya administrasi bank");
});
