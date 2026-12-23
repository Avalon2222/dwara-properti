import assert from "node:assert/strict";
import { test } from "node:test";
import { berkasIcs, hariIniWib, HARI_MAJU, JAM, jamTerisi, kodeSurvei, nomorWa, periksa, pesanSurvei, rentangTanggal, tautanWa } from "../src/lib/survei.ts";
import type { Survei } from "../src/lib/survei.ts";

const hariIni = "2027-01-10";
const dasar: Survei = { nama: "Rani Pratama", wa: "0812-3456-7890", estate: "sagara-villas", unit: "sagara-9", tanggal: "2027-01-16", jam: "", catatan: "" };
const jamKosong = (data: Survei) => JAM.find((jam) => !jamTerisi(data.estate, data.tanggal).includes(jam))!;
const lengkap = { ...dasar, jam: jamKosong(dasar) };

test("tanggal hari ini memakai waktu Jakarta", () => {
  assert.equal(hariIniWib(new Date("2027-01-10T16:59:00Z")), "2027-01-10");
  assert.equal(hariIniWib(new Date("2027-01-10T17:00:00Z")), "2027-01-11");
});

test("survei bisa dipesan mulai besok sampai batas hari maju", () => {
  const { min, max } = rentangTanggal(hariIni);
  assert.equal(min, "2027-01-11");
  assert.equal((new Date(max).getTime() - new Date(hariIni).getTime()) / 86_400_000, HARI_MAJU);
});

test("nomor WhatsApp dirapikan ke bentuk 62", () => {
  assert.equal(nomorWa("0812-3456-7890"), "6281234567890");
  assert.equal(nomorWa("+62 812 3456 7890"), "6281234567890");
  assert.equal(nomorWa("81234567890"), "6281234567890");
  assert.equal(nomorWa("021-555-1234"), null);
  assert.equal(nomorWa("0812"), null);
});

test("isian lengkap lolos, isian salah ditandai", () => {
  assert.deepEqual(periksa(lengkap, hariIni), {});
  assert.deepEqual(periksa({ ...lengkap, nama: " ", wa: "", estate: "", tanggal: "", jam: "" }, hariIni), { nama: "wajib", wa: "wajib", estate: "wajib", tanggal: "wajib", jam: "wajib" });
  assert.equal(periksa({ ...lengkap, wa: "12345" }, hariIni).wa, "format");
  assert.equal(periksa({ ...lengkap, tanggal: hariIni }, hariIni).tanggal, "rentang");
  assert.equal(periksa({ ...lengkap, tanggal: "2027-06-01" }, hariIni).tanggal, "rentang");
});

test("jam yang sudah terisi ditolak dan selalu ada jam kosong", () => {
  for (let hari = 11; hari <= 28; hari++) {
    const tanggal = `2027-01-${hari}`;
    const terisi = jamTerisi("sagara-villas", tanggal);
    assert.ok(terisi.length < JAM.length, `${tanggal}: masih ada jam kosong`);
    assert.deepEqual(terisi, jamTerisi("sagara-villas", tanggal), "jam terisi tidak berubah-ubah");
    for (const jam of terisi) assert.equal(periksa({ ...lengkap, tanggal, jam }, hariIni).jam, "penuh");
  }
});

test("kode survei tetap untuk isian yang sama", () => {
  const kode = kodeSurvei(lengkap);
  assert.match(kode, /^DW-270116-[A-Z2-9]{4}$/);
  assert.equal(kode, kodeSurvei({ ...lengkap, wa: "+62 812 3456 7890", nama: " rani pratama " }));
  assert.notEqual(kode, kodeSurvei({ ...lengkap, nama: "Orang Lain" }));
});

test("pesan dan berkas kalender memuat rincian survei", () => {
  const pesan = pesanSurvei(lengkap, "id");
  assert.ok(pesan.includes("Sagara Villas") && pesan.includes("Sagara 9") && pesan.includes(lengkap.jam) && pesan.includes(kodeSurvei(lengkap)));
  assert.ok(pesanSurvei(lengkap, "en").includes("Sagara Villas"));
  assert.equal(tautanWa("halo dunia"), "https://wa.me/?text=halo%20dunia");
  assert.equal(tautanWa("halo", "628123"), "https://wa.me/628123?text=halo");

  const ics = berkasIcs(lengkap, "id", new Date("2027-01-10T03:00:00Z"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR") && ics.trimEnd().endsWith("END:VCALENDAR"));
  const [jam, menit] = lengkap.jam.split(".").map(Number);
  const mulaiUtc = `20270116T${String(jam - 7).padStart(2, "0")}${String(menit).padStart(2, "0")}00Z`;
  assert.ok(ics.includes(`DTSTART:${mulaiUtc}`), "jam WIB diubah ke UTC");
  assert.ok(ics.includes("Sagara Villas"));
});
