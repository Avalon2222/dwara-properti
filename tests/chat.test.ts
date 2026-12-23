import assert from "node:assert/strict";
import { test } from "node:test";
import { faq } from "../src/content/faq.ts";
import { kprDefault } from "../src/content/site.ts";
import { units } from "../src/content/units.ts";
import { baca, bacaPersen, bacaUang, bacaUnit, rapi } from "../src/lib/chat/baca.ts";
import { fakta, petunjuk } from "../src/lib/chat/fakta.ts";
import { cocokFaq, jawab } from "../src/lib/chat/mesin.ts";
import type { Answer, Turn } from "../src/lib/chat/mesin.ts";
import { bacaBalasan } from "../src/lib/chat/model.ts";
import { rupiahPenuh } from "../src/lib/format.ts";
import { kemampuan, simulasi } from "../src/lib/kpr.ts";
import { stokUnit } from "../src/lib/siteplan.ts";

const uang = (teks: string) => bacaUang(rapi(teks)).map((item) => item.nilai);
const tanya = (teks: string, lang: "id" | "en" = "id") => jawab([{ role: "user", text: teks }], lang);

/** Menjalankan obrolan beberapa giliran dan mengembalikan jawaban terakhir. */
function obrolan(pesan: string[], lang: "id" | "en" = "id"): Answer {
  const turns: Turn[] = [];
  let jawaban: Answer = jawab([], lang);
  for (const teks of pesan) {
    turns.push({ role: "user", text: teks });
    jawaban = jawab(turns, lang);
    const nama = (jawaban.units ?? []).map((slug) => units.find((unit) => unit.slug === slug)!.name);
    turns.push({ role: "assistant", text: nama.length ? `${jawaban.text}\n[${nama.join("; ")}]` : jawaban.text });
  }
  return jawaban;
}

test("nominal rupiah dibaca dari berbagai cara tulis", () => {
  assert.deepEqual(uang("Rp 2,15 M"), [2_150_000_000]);
  assert.deepEqual(uang("budget 2.5M"), [2_500_000_000]);
  assert.deepEqual(uang("850 jt"), [850_000_000]);
  assert.deepEqual(uang("1.500 juta"), [1_500_000_000]);
  assert.deepEqual(uang("Rp 13.512.000 per bulan"), [13_512_000]);
  assert.deepEqual(uang("IDR 2.15 bn and IDR 13,512,000"), [2_150_000_000, 13_512_000]);
  assert.deepEqual(uang("3 miliar atau 40 juta"), [3_000_000_000, 40_000_000]);
  assert.deepEqual(uang("3 kamar, 2 lantai, 15 tahun, 20%"), []);
  assert.deepEqual(uang("luas tanah 200 m dan kolam 3 x 8 m"), [], "meter bukan miliar");
  assert.deepEqual(bacaPersen("dp 20% bunga 4,9 persen"), [20, 4.9]);
});

test("isi pesan dibaca: kota, kamar, harga, gaji, uang muka, tenor", () => {
  const b = baca(rapi("Cari rumah 3 kamar di Bandung di bawah 4 M, yang siap huni"));
  assert.equal(b.kota, "bandung");
  assert.equal(b.kt, 3);
  assert.equal(b.harga, 4_000_000_000);
  assert.equal(b.status, "siap-huni");
  assert.equal(baca(rapi("gaji saya 45 juta per bulan")).gaji, 45_000_000);
  assert.equal(baca(rapi("cicilan maksimal 20 juta per bulan")).cicilan, 20_000_000);
  assert.equal(baca(rapi("kpr dp 30% tenor 20 tahun")).dp, 30);
  assert.equal(baca(rapi("kpr dp 30% tenor 20 tahun")).tenor, 20);
  assert.equal(baca(rapi("rumah di atas 6 M")).hargaMin, 6_000_000_000);
  assert.equal(baca(rapi("single storey home with a pool")).lantai, 1);
  assert.equal(baca(rapi("single storey home with a pool")).kolam, true);
});

test("nama tipe dikenali tanpa tertukar kata sehari-hari", () => {
  assert.deepEqual(bacaUnit(rapi("bandingkan Sagara 9 dengan sagara 12")).map((unit) => unit.slug), ["sagara-9", "sagara-12"]);
  assert.deepEqual(bacaUnit(rapi("tipe teras dan Tipe Loft")).map((unit) => unit.slug), ["kayana-teras", "kayana-loft"]);
  assert.deepEqual(bacaUnit(rapi("rumah dengan teras luas dekat danau saat senja")), []);
  assert.deepEqual(bacaUnit(rapi("perumahan navara dan arunya")), [], "nama perumahan bukan nama tipe");
  for (const unit of units) assert.equal(bacaUnit(rapi(`info ${unit.name}`))[0]?.slug, unit.slug, unit.name);
});

test("pertanyaan asli atau tidak selalu dijawab jujur", () => {
  for (const teks of ["ini beneran agen properti?", "dwara perusahaan asli?", "is this a real company?", "apakah ini penipuan", "siapa yang bikin web ini"]) {
    const jawaban = tanya(teks);
    assert.equal(jawaban.niat, "konsep", teks);
    assert.match(jawaban.text, /proyek konsep/);
  }
  assert.match(tanya("is this legit?", "en").text, /concept project/);
  assert.notEqual(tanya("real estate di bandung ada?").niat, "konsep");
});

test("pencarian memakai syarat dari pesan", () => {
  const jawaban = tanya("rumah di bawah 3 M di depok");
  assert.equal(jawaban.niat, "cari");
  assert.deepEqual(jawaban.units, ["navara-vara"]);
  const aksi = jawaban.actions![0];
  assert.ok(aksi.kind === "filter" && aksi.filter.kota === "depok" && aksi.filter.maks === 3000);

  const kolam = tanya("ada rumah 4 kamar dengan kolam pribadi?");
  assert.ok(kolam.units!.length > 0 && kolam.units!.every((slug) => units.find((unit) => unit.slug === slug)!.kolam));

  const kosong = tanya("rumah di bekasi di bawah 500 juta");
  assert.equal(kosong.niat, "cari");
  assert.match(kosong.text, /Belum ada/);
  assert.ok(kosong.units!.length > 0, "tetap menawarkan yang paling mendekati");
});

test("kartu KPR sama persis dengan mesin simulasi", () => {
  const loft = units.find((unit) => unit.slug === "kayana-loft")!;
  const jawaban = tanya("cicilan tipe loft dp 30% tenor 20 tahun");
  const hasil = simulasi({ harga: loft.harga * 1e6, ...kprDefault, dpPersen: 30, tenorTahun: 20 });
  assert.equal(jawaban.niat, "kpr");
  assert.ok(jawaban.card!.total!.value.startsWith(rupiahPenuh(hasil.cicilanFix)));
  assert.ok(jawaban.text.includes(rupiahPenuh(hasil.cicilanFix)));
  const aksi = jawaban.actions![0];
  assert.ok(aksi.kind === "kpr" && aksi.isi.unit === "kayana-loft" && aksi.isi.dp === 30 && aksi.isi.tenor === 20);

  const bebas = tanya("kpr rumah 3 M uang muka 25%");
  assert.ok(bebas.card!.total!.value.startsWith(rupiahPenuh(simulasi({ harga: 3e9, ...kprDefault, dpPersen: 25 }).cicilanFix)));

  const rupiah = tanya("cicilan tipe loft dp 300 juta");
  assert.ok(rupiah.card!.lines.some((baris) => baris.value === "Rp 300 jt"), "uang muka dalam rupiah diubah ke persen");
});

test("lanjutan singkat memakai konteks obrolan", () => {
  const lanjut = obrolan(["rumah di bawah 3 M di depok", "cicilannya berapa?", "kalau dp 30%?", "tenor 20 tahun"]);
  const vara = units.find((unit) => unit.slug === "navara-vara")!;
  assert.equal(lanjut.niat, "kpr");
  assert.ok(lanjut.text.includes(rupiahPenuh(simulasi({ harga: vara.harga * 1e6, ...kprDefault, dpPersen: 30, tenorTahun: 20 }).cicilanFix)));

  assert.equal(obrolan(["fasilitas lembayung dago apa saja", "promonya?"]).niat, "promo");
  assert.match(obrolan(["fasilitas lembayung dago apa saja", "promonya?"]).text, /Lembayung Dago/);
  assert.deepEqual(obrolan(["kayana terrace", "yang 3 kamar"]).units, ["kayana-loft", "kayana-teras"]);
  assert.equal(obrolan(["tipe senja", "stoknya masih ada?"]).niat, "stok");
});

test("kemampuan beli dihitung dari penghasilan", () => {
  const jawaban = tanya("gaji 60 juta bisa beli rumah yang mana?");
  const mampu = kemampuan(60_000_000, 0, kprDefault.dpPersen, kprDefault.tenorTahun, kprDefault.bungaFloating);
  assert.equal(jawaban.niat, "mampu");
  assert.ok(jawaban.units!.every((slug) => units.find((unit) => unit.slug === slug)!.harga * 1e6 <= mampu.hargaMaks));
  const kecil = tanya("gaji 8 juta bisa beli apa");
  assert.equal(kecil.units!.length, 0);
  assert.match(kecil.text, /Tipe Loft/);
});

test("stok, perbandingan, survei, dan kontak", () => {
  const stok = tanya("stok sagara 9");
  assert.equal(stok.niat, "stok");
  assert.ok(stok.text.includes(`${stokUnit("sagara-9").tersedia} dari ${stokUnit("sagara-9").total}`));

  const banding = tanya("bandingkan sagara 9 dan sagara 12");
  assert.equal(banding.niat, "banding");
  assert.deepEqual(banding.table!.names, ["Sagara 9", "Sagara 12"]);
  assert.ok(banding.actions![0].kind === "tautan" && banding.actions![0].href === "/bandingkan?u=sagara-9,sagara-12");

  const survei = tanya("mau survei navara park hari sabtu");
  assert.equal(survei.niat, "survei");
  assert.ok(survei.actions![0].kind === "survei" && survei.actions![0].isi.estate === "navara-park");

  const kontak = tanya("ada nomor wa yang bisa dihubungi?");
  assert.equal(kontak.niat, "kontak");
  assert.doesNotMatch(kontak.text, /\d{9,}/, "tidak mengarang nomor telepon");
});

test("pertanyaan umum dijawab dari berkas tanya jawab", () => {
  assert.equal(cocokFaq(rapi("harga sudah termasuk ppn?"))?.id, "ppn");
  assert.equal(cocokFaq(rapi("berapa minggu prosesnya")), undefined, "minggu sebagai lama waktu bukan soal akhir pekan");
  assert.equal(tanya("apa beda indent dan siap huni").text, faq.find((item) => item.id === "indent")!.a.id);
  assert.equal(tanya("which bank do you work with", "en").text, faq.find((item) => item.id === "bank")!.a.en);
  assert.equal(tanya("rumah siap huni di bekasi").niat, "cari", "siap huni sebagai syarat pencarian");
  assert.equal(tanya("booking fee berapa").niat, "faq");
});

test("di luar topik tidak dijawab asal", () => {
  for (const teks of ["cuaca hari ini gimana", "siapa presiden amerika", "tolong buatkan puisi"]) assert.equal(tanya(teks).niat, "lain", teks);
});

test("setiap jawaban punya teks dalam dua bahasa dan tombol yang sah", () => {
  const contoh = ["halo", "rumah termurah", "tipe giri", "sagara villas", "promo apa saja", "perumahan apa saja", "cicilan 15 juta per bulan dapat apa", "bunganya berapa", "akses samara lakeside", "progres arunya hills"];
  for (const lang of ["id", "en"] as const) {
    for (const teks of contoh) {
      const jawaban = tanya(teks, lang);
      assert.ok(jawaban.text.length > 20, `${lang}: ${teks}`);
      assert.doesNotMatch(jawaban.text, /undefined|NaN|\[object/, `${lang}: ${teks}`);
      for (const slug of jawaban.units ?? []) assert.ok(units.some((unit) => unit.slug === slug));
      for (const aksi of jawaban.actions ?? []) if (aksi.kind === "tautan") assert.match(aksi.href, /^\/(#|perumahan\/|unit\/|bandingkan)/);
    }
  }
  assert.match(tanya("cheapest home", "en").text, /types/);
});

test("balasan model ditolak kalau memuat angka, tipe, atau janji yang tidak dikenal", () => {
  const turns: Turn[] = [{ role: "user", text: "rumah di bawah 3 M di depok" }];
  const jawaban = jawab(turns, "id");
  const periksa = (reply: string) => bacaBalasan(JSON.stringify({ reply }), jawaban, turns, "id");
  assert.ok(periksa("Di Depok ada Tipe Vara di Navara Park seharga Rp 2,48 M, masih di bawah anggaran Rp 3 M Anda."));
  assert.ok(periksa("Ada Tipe Vara, cicilannya mulai Rp 15,6 jt per bulan dengan uang muka 20%."));
  assert.equal(periksa("Di Depok ada Tipe Vara seharga Rp 2,3 M, cocok dengan anggaran Anda."), null, "harga dikarang");
  assert.equal(periksa("Ada Tipe Vara seharga Rp 2,48 M dengan bunga 3,5% per tahun."), null, "persen dikarang");
  assert.equal(periksa("Ada Tipe Vara seharga Rp 2,48 M. Harganya pasti naik tahun depan."), null, "janji kenaikan harga");
  assert.equal(periksa("Ada Tipe Vara dan Sagara 9 yang cocok untuk anggaran Anda di Depok."), null, "tipe di luar hasil");
  assert.equal(periksa("Silakan hubungi agen kami di 0812 3456 7890 untuk Tipe Vara."), null, "nomor telepon dikarang");
  assert.equal(periksa("Oke."), null);
  assert.equal(
    periksa(
      "Di Depok ada Tipe Vara di Navara Park seharga Rp 2,48 M. Tipe ini punya tiga kamar tidur dan dua kamar mandi di dua lantai, dengan cicilan mulai Rp 15,6 jt per bulan. Lokasinya di Cinere, Depok, dan statusnya indent. Rumah ini masih di bawah anggaran Rp 3 M Anda, jadi bisa menjadi pilihan yang baik untuk keluarga.",
    ),
    null,
    "pengantar mengulang isi kartu",
  );
  assert.equal(bacaBalasan("bukan json", jawaban, turns, "id"), null);
});

test("petunjuk model memuat fakta, draf, dan muat dalam batas", () => {
  for (const lang of ["id", "en"] as const) {
    const data = fakta(lang);
    for (const unit of units) assert.ok(data.includes(unit.name), unit.name);
    const isi = petunjuk(tanya("rumah di bawah 3 M di depok", lang), lang);
    assert.ok(isi.includes("PROYEK KONSEP") && isi.includes("Tipe Vara"));
    assert.ok(isi.length < 12_000, `petunjuk ${lang}: ${isi.length} karakter`);
  }
});

test("urutan kartu bisa dirujuk: yang kedua, nomor 3, the last one", () => {
  const daftar = obrolan(["rumah yang ada kolam renang pribadi"]).units!;
  assert.ok(daftar.length >= 3);

  const kedua = obrolan(["rumah yang ada kolam renang pribadi", "yang kedua cicilannya berapa kalau DP 25%?"]);
  assert.equal(kedua.niat, "kpr");
  assert.ok(kedua.card?.title.includes(units.find((unit) => unit.slug === daftar[1])!.name));

  const terakhir = obrolan(["rumah yang ada kolam renang pribadi", "kalau yang terakhir stoknya masih ada?"]);
  assert.equal(terakhir.niat, "stok");
  assert.deepEqual(terakhir.units, [daftar.at(-1)]);

  // "Nomor 2" merujuk kartu, bukan menanyakan nomor telepon.
  const nomor = obrolan(["rumah yang ada kolam renang pribadi", "nomor 2 dong detailnya"]);
  assert.deepEqual(nomor.units, [daftar[1]]);
  assert.equal(obrolan(["rumah yang ada kolam renang pribadi", "nomor WA agennya berapa?"]).niat, "kontak");

  const banding = obrolan(["rumah yang ada kolam renang pribadi", "bandingin yang pertama sama yang ketiga"]);
  assert.equal(banding.niat, "banding");
  assert.deepEqual(banding.table?.names, [daftar[0], daftar[2]].map((slug) => units.find((unit) => unit.slug === slug)!.name));

  const inggris = obrolan(["homes with a private pool", "tell me about the second one"], "en");
  assert.deepEqual(inggris.units, [daftar[1]]);

  // Tanpa daftar sebelumnya, atau saat tipe disebut namanya, urutan tidak dipakai.
  assert.notEqual(obrolan(["yang kedua gimana?"]).niat, "unit");
  const loft = obrolan(["rumah yang ada kolam renang pribadi", "cicilan Tipe Loft untuk tahun yang pertama berapa?"]);
  assert.ok(loft.card?.title.includes("Tipe Loft"));
});
