"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { kprDefault } from "@/content/site";
import { unitBySlug, units } from "@/content/units";
import { hargaRingkas, jutaKeRupiah, rupiahPenuh, rupiahRingkas } from "@/lib/format";
import { ambilTitipan, bukaSurvei, PERISTIWA, terapkanFilter } from "@/lib/jembatan";
import type { IsiKpr } from "@/lib/jembatan";
import { BATAS, biayaAwal, kemampuan, RASIO_CICILAN, simulasi } from "@/lib/kpr";
import type { KprHasil } from "@/lib/kpr";
import { estateOf } from "@/lib/ringkas";
import { filterKosong } from "@/lib/search";
import { tx } from "@/lib/types";
import type { Lang } from "@/lib/types";

const ribuan = (nilai: number) => Math.round(nilai / 1000) * 1000;

/** Sisa pokok pinjaman dari tahun ke tahun. Satu seri, jadi tanpa legenda. */
function Grafik({ hasil, tahunFix, lang }: { hasil: KprHasil; tahunFix: number; lang: Lang }) {
  const [aktif, setAktif] = useState<number | null>(null);
  const box = useRef<SVGSVGElement>(null);
  const W = 560;
  const H = 240;
  const pad = { l: 58, r: 14, t: 26, b: 30 };
  const data = hasil.jadwal;
  const akhir = data.length - 1;
  const maks = Math.max(1, hasil.pokok);
  const x = (tahun: number) => pad.l + (tahun / Math.max(1, akhir)) * (W - pad.l - pad.r);
  const y = (sisa: number) => pad.t + (1 - sisa / maks) * (H - pad.t - pad.b);
  const garis = data.map((titik, i) => `${i ? "L" : "M"}${x(titik.tahun).toFixed(1)} ${y(titik.sisa).toFixed(1)}`).join(" ");
  const luas = `${garis} L${x(akhir).toFixed(1)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const langkah = akhir <= 10 ? 2 : 5;
  const tahunLabel = data.filter((titik) => titik.tahun % langkah === 0 || titik.tahun === akhir).map((titik) => titik.tahun);
  const titik = aktif === null ? null : data[aktif];

  const pilih = (event: ReactPointerEvent<SVGSVGElement>) => {
    const kotak = box.current?.getBoundingClientRect();
    if (!kotak) return;
    const posisi = ((event.clientX - kotak.left) / kotak.width) * W;
    setAktif(Math.max(0, Math.min(akhir, Math.round(((posisi - pad.l) / (W - pad.l - pad.r)) * akhir))));
  };

  return (
    <figure className="kpr-chart">
      <figcaption>{lang === "id" ? "Sisa pokok pinjaman" : "Remaining principal"}</figcaption>
      <div className="kpr-plot">
        <svg
          ref={box}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={lang === "id" ? `Sisa pokok pinjaman turun dari ${rupiahRingkas(hasil.pokok, lang)} menjadi nol dalam ${akhir} tahun.` : `Remaining principal falls from ${rupiahRingkas(hasil.pokok, lang)} to zero over ${akhir} years.`}
          tabIndex={0}
          onPointerMove={pilih}
          onPointerDown={pilih}
          onPointerLeave={() => setAktif(null)}
          onBlur={() => setAktif(null)}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") setAktif(Math.min(akhir, (aktif ?? -1) + 1));
            if (event.key === "ArrowLeft") setAktif(Math.max(0, (aktif ?? akhir + 1) - 1));
          }}
        >
          {[0, 0.5, 1].map((bagian) => (
            <g key={bagian}>
              <line className="kpr-grid" x1={pad.l} x2={W - pad.r} y1={y(maks * bagian)} y2={y(maks * bagian)} />
              <text className="kpr-tick" x={pad.l - 8} y={y(maks * bagian) + 4} textAnchor="end">
                {bagian === 0 ? "0" : rupiahRingkas(maks * bagian, lang).replace(/^(Rp|IDR)\s/, "")}
              </text>
            </g>
          ))}
          {tahunLabel.map((tahun) => (
            <text className="kpr-tick" key={tahun} x={x(tahun)} y={H - 8} textAnchor={tahun === akhir ? "end" : tahun === 0 ? "start" : "middle"}>
              {tahun === 0 ? (lang === "id" ? "Akad" : "Start") : `${lang === "id" ? "Th" : "Yr"} ${tahun}`}
            </text>
          ))}
          {tahunFix > 0 && tahunFix < akhir && (
            <g>
              <line className="kpr-ref" x1={x(tahunFix)} x2={x(tahunFix)} y1={pad.t - 8} y2={y(0)} />
              <text className="kpr-ref-label" x={x(tahunFix) + 6} y={pad.t - 12}>
                {lang === "id" ? `Bunga tetap berakhir, tahun ke-${tahunFix}` : `Fixed rate ends, year ${tahunFix}`}
              </text>
            </g>
          )}
          <path className="kpr-area" d={luas} />
          <path className="kpr-line" d={garis} />
          {titik && (
            <g>
              <line className="kpr-cross" x1={x(titik.tahun)} x2={x(titik.tahun)} y1={pad.t} y2={y(0)} />
              <circle className="kpr-dot" cx={x(titik.tahun)} cy={y(titik.sisa)} r="5" />
            </g>
          )}
        </svg>
        {titik && (
          <div className="kpr-tip" style={{ left: `${(x(titik.tahun) / W) * 100}%` }} data-side={titik.tahun > akhir * 0.6 ? "left" : "right"}>
            <b>{rupiahRingkas(titik.sisa, lang)}</b>
            <span>{titik.tahun === 0 ? (lang === "id" ? "saat akad" : "at signing") : lang === "id" ? `sisa pokok di akhir tahun ke-${titik.tahun}` : `left at the end of year ${titik.tahun}`}</span>
            {titik.tahun < akhir && (
              <span>
                {lang === "id" ? "cicilan" : "instalment"} {rupiahRingkas(titik.cicilan, lang)}
                {lang === "id" ? "/bln" : "/mo"}
              </span>
            )}
          </div>
        )}
      </div>
      <details className="kpr-table">
        <summary>{lang === "id" ? "Lihat sebagai tabel" : "View as a table"}</summary>
        <table>
          <thead>
            <tr>
              <th>{lang === "id" ? "Akhir tahun" : "End of year"}</th>
              <th>{lang === "id" ? "Cicilan per bulan" : "Monthly instalment"}</th>
              <th>{lang === "id" ? "Sisa pokok" : "Principal left"}</th>
            </tr>
          </thead>
          <tbody>
            {data.slice(1).map((baris, i) => (
              <tr key={baris.tahun}>
                <td>{baris.tahun}</td>
                <td>{rupiahPenuh(ribuan(data[i].cicilan), lang)}</td>
                <td>{rupiahPenuh(ribuan(baris.sisa), lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function Geser({ label, nilai, min, max, step, onChange, tampil }: { label: string; nilai: number; min: number; max: number; step: number; onChange: (nilai: number) => void; tampil: string }) {
  return (
    <label className="slider">
      <span>
        {label}
        <b>{tampil}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={nilai} onChange={(event) => onChange(Number(event.target.value))} style={{ ["--fill" as string]: `${((nilai - min) / (max - min)) * 100}%` }} />
    </label>
  );
}

export function Kpr() {
  const { lang, t } = useLang();
  const [mode, setMode] = useState<"cicilan" | "kemampuan">("cicilan");
  const [slug, setSlug] = useState(units[0].slug);
  const [harga, setHarga] = useState(units[0].harga);
  const [dp, setDp] = useState(kprDefault.dpPersen);
  const [tenor, setTenor] = useState(kprDefault.tenorTahun);
  const [fix, setFix] = useState(kprDefault.bungaFix);
  const [tahunFix, setTahunFix] = useState(kprDefault.tahunFix);
  const [floating, setFloating] = useState(kprDefault.bungaFloating);
  const [gaji, setGaji] = useState(30);
  const [lain, setLain] = useState(0);

  useEffect(() => {
    const isi = (data: IsiKpr) => {
      const unit = data.unit ? unitBySlug(data.unit) : undefined;
      if (unit) {
        setSlug(unit.slug);
        setHarga(unit.harga);
      } else if (data.harga) {
        setSlug("");
        setHarga(Math.max(300, Math.min(20000, Math.round(data.harga))));
      }
      if (data.dp) setDp(Math.max(BATAS.dpMin, Math.min(BATAS.dpMax, Math.round(data.dp))));
      if (data.tenor) setTenor(Math.max(BATAS.tenorMin, Math.min(BATAS.tenorMax, Math.round(data.tenor))));
      if (data.penghasilan) {
        setGaji(Math.max(5, Math.min(300, Math.round(data.penghasilan))));
        setMode("kemampuan");
      } else setMode("cicilan");
    };
    const titipan = ambilTitipan<IsiKpr>(PERISTIWA.kpr);
    if (titipan) isi(titipan);
    const onKpr = (event: Event) => isi((event as CustomEvent<IsiKpr>).detail);
    window.addEventListener(PERISTIWA.kpr, onKpr);
    return () => window.removeEventListener(PERISTIWA.kpr, onKpr);
  }, []);

  const unit = slug ? unitBySlug(slug) : undefined;
  const hasil = useMemo(() => simulasi({ harga: jutaKeRupiah(harga), dpPersen: dp, tenorTahun: tenor, bungaFix: fix, tahunFix, bungaFloating: floating }), [harga, dp, tenor, fix, tahunFix, floating]);
  const biaya = useMemo(() => biayaAwal(jutaKeRupiah(harga), hasil.pokok), [harga, hasil.pokok]);
  const mampu = useMemo(() => kemampuan(jutaKeRupiah(gaji), jutaKeRupiah(lain), dp, tenor, floating), [gaji, lain, dp, tenor, floating]);
  const maksJuta = Math.floor(mampu.hargaMaks / 1_000_000);
  const cocok = useMemo(() => units.filter((item) => item.harga <= maksJuta).sort((a, b) => b.harga - a.harga), [maksJuta]);
  const termurah = useMemo(() => [...units].sort((a, b) => a.harga - b.harga)[0], []);
  const perBulan = t(tx("/bulan", "/month"));
  const tetapTerus = tahunFix >= tenor;

  return (
    <section className="section" id="kpr">
      <div className="wrap">
        <header className="section-head">
          <div>
            <p className="eyebrow">{t(tx("Simulasi KPR", "Mortgage calculator"))}</p>
            <h2 className="display">
              {lang === "id" ? (
                <>
                  Hitung dulu, <em>baru</em> jatuh cinta.
                </>
              ) : (
                <>
                  Do the maths <em>before</em> you fall in love.
                </>
              )}
            </h2>
          </div>
          <p>
            {t(
              tx(
                "Cicilan dihitung dengan bunga tetap di awal lalu bunga mengambang, termasuk perkiraan pajak dan biaya akad. Semua angka bisa diubah.",
                "Instalments use a fixed rate first and a floating rate after, with estimated taxes and closing fees. Every number can be changed.",
              ),
            )}
          </p>
        </header>

        <div className="kpr">
          <div className="kpr-form">
            <div className="tabs tabs-fill" role="tablist" aria-label={t(tx("Cara menghitung", "Calculation mode"))}>
              <button type="button" role="tab" aria-selected={mode === "cicilan"} onClick={() => setMode("cicilan")}>
                {t(tx("Dari harga rumah", "From a home price"))}
              </button>
              <button type="button" role="tab" aria-selected={mode === "kemampuan"} onClick={() => setMode("kemampuan")}>
                {t(tx("Dari penghasilan", "From my income"))}
              </button>
            </div>

            {mode === "cicilan" ? (
              <>
                <label className="field">
                  <span>{t(tx("Pilih tipe rumah", "Choose a home type"))}</span>
                  <select
                    value={slug}
                    onChange={(event) => {
                      setSlug(event.target.value);
                      const pilihan = unitBySlug(event.target.value);
                      if (pilihan) setHarga(pilihan.harga);
                    }}
                  >
                    {units.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {estateOf(item).name} · {item.name} ({hargaRingkas(item.harga, lang)})
                      </option>
                    ))}
                    <option value="">{t(tx("Harga lain", "Another price"))}</option>
                  </select>
                </label>
                <Geser
                  label={t(tx("Harga rumah", "Home price"))}
                  nilai={harga}
                  min={500}
                  max={12000}
                  step={50}
                  onChange={(nilai) => {
                    setHarga(nilai);
                    setSlug("");
                  }}
                  tampil={hargaRingkas(harga, lang)}
                />
              </>
            ) : (
              <>
                <Geser label={t(tx("Penghasilan bersih per bulan", "Net monthly income"))} nilai={gaji} min={8} max={200} step={1} onChange={setGaji} tampil={rupiahRingkas(jutaKeRupiah(gaji), lang)} />
                <Geser label={t(tx("Cicilan lain yang masih berjalan", "Other ongoing instalments"))} nilai={lain} min={0} max={50} step={0.5} onChange={setLain} tampil={rupiahRingkas(jutaKeRupiah(lain), lang)} />
              </>
            )}

            <Geser label={t(tx("Uang muka", "Down payment"))} nilai={dp} min={BATAS.dpMin} max={BATAS.dpMax} step={5} onChange={setDp} tampil={mode === "cicilan" ? `${dp}% · ${rupiahRingkas(hasil.dp, lang)}` : `${dp}%`} />
            <Geser label={t(tx("Jangka waktu", "Loan term"))} nilai={tenor} min={BATAS.tenorMin} max={BATAS.tenorMax} step={1} onChange={setTenor} tampil={`${tenor} ${t(tx("tahun", "years"))}`} />

            <div className="kpr-rates">
              {mode === "cicilan" && (
                <>
                  <label className="field">
                    <span>{t(tx("Bunga tetap", "Fixed rate"))}</span>
                    <span className="unit-input">
                      <input type="number" inputMode="decimal" min={BATAS.bungaMin} max={BATAS.bungaMax} step={0.1} value={fix} onChange={(event) => setFix(Number(event.target.value))} />
                      <i>%</i>
                    </span>
                  </label>
                  <label className="field">
                    <span>{t(tx("Selama", "For"))}</span>
                    <select value={tahunFix} onChange={(event) => setTahunFix(Number(event.target.value))}>
                      {[1, 2, 3, 5, 10].map((tahun) => (
                        <option key={tahun} value={tahun}>
                          {tahun} {t(tx("tahun", tahun > 1 ? "years" : "year"))}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <label className="field">
                <span>{t(tx("Bunga mengambang", "Floating rate"))}</span>
                <span className="unit-input">
                  <input type="number" inputMode="decimal" min={BATAS.bungaMin} max={BATAS.bungaMax} step={0.1} value={floating} onChange={(event) => setFloating(Number(event.target.value))} />
                  <i>%</i>
                </span>
              </label>
            </div>
            <p className="kpr-note">
              {t(
                tx(
                  "Angka bunga di atas adalah asumsi simulasi, bukan penawaran bank. Bunga, biaya, dan persetujuan kredit ditentukan oleh bank masing-masing.",
                  "The rates above are simulation assumptions, not a bank offer. Rates, fees, and approval are decided by each bank.",
                ),
              )}
            </p>
          </div>

          {mode === "cicilan" ? (
            <div className="kpr-result" aria-live="polite">
              <p className="kpr-label">
                {tetapTerus ? t(tx("Cicilan per bulan", "Monthly instalment")) : t(tx(`Cicilan ${tahunFix} tahun pertama`, `Instalment for the first ${tahunFix} ${tahunFix > 1 ? "years" : "year"}`))}
                {unit ? ` · ${unit.name}` : ""}
              </p>
              <p className="kpr-big display">
                {rupiahPenuh(ribuan(hasil.cicilanFix), lang)}
                <span>{perBulan}</span>
              </p>
              {!tetapTerus && (
                <p className="kpr-after">
                  {t(tx("Setelah itu sekitar", "After that, about"))} <b>{rupiahPenuh(ribuan(hasil.cicilanFloating), lang)}</b>
                  {perBulan} {t(tx(`dengan bunga mengambang ${floating}%.`, `at a ${floating}% floating rate.`))}
                </p>
              )}
              <dl className="kpr-rows">
                <div>
                  <dt>{t(tx(`Uang muka ${dp}%`, `Down payment ${dp}%`))}</dt>
                  <dd>{rupiahRingkas(hasil.dp, lang)}</dd>
                </div>
                <div>
                  <dt>{t(tx("Pokok pinjaman", "Loan principal"))}</dt>
                  <dd>{rupiahRingkas(hasil.pokok, lang)}</dd>
                </div>
                <div>
                  <dt>{t(tx("Penghasilan minimal yang disarankan", "Suggested minimum income"))}</dt>
                  <dd>
                    {rupiahRingkas(hasil.gajiMinimal, lang)}
                    {perBulan}
                  </dd>
                </div>
                <div>
                  <dt>{t(tx("Perkiraan pajak dan biaya akad", "Estimated taxes and closing fees"))}</dt>
                  <dd>{rupiahRingkas(biaya.total, lang)}</dd>
                </div>
                <div className="kpr-total">
                  <dt>{t(tx("Dana yang perlu disiapkan di awal", "Cash needed up front"))}</dt>
                  <dd>{rupiahRingkas(hasil.dp + biaya.total, lang)}</dd>
                </div>
              </dl>
              <details className="kpr-fees">
                <summary>{t(tx("Rincian pajak dan biaya", "Tax and fee breakdown"))}</summary>
                <dl className="kpr-rows">
                  <div>
                    <dt>BPHTB (5%)</dt>
                    <dd>{rupiahRingkas(biaya.bphtb, lang)}</dd>
                  </div>
                  <div>
                    <dt>{t(tx("Notaris, AJB, dan balik nama", "Notary, deed, and title transfer"))}</dt>
                    <dd>{rupiahRingkas(biaya.notaris, lang)}</dd>
                  </div>
                  <div>
                    <dt>{t(tx("Provisi bank (1%)", "Bank provision (1%)"))}</dt>
                    <dd>{rupiahRingkas(biaya.provisi, lang)}</dd>
                  </div>
                  <div>
                    <dt>{t(tx("Asuransi jiwa dan kebakaran", "Life and fire insurance"))}</dt>
                    <dd>{rupiahRingkas(biaya.asuransi, lang)}</dd>
                  </div>
                  <div>
                    <dt>{t(tx("Administrasi", "Administration"))}</dt>
                    <dd>{rupiahRingkas(biaya.administrasi, lang)}</dd>
                  </div>
                </dl>
              </details>
              <Grafik hasil={hasil} tahunFix={tetapTerus ? 0 : tahunFix} lang={lang} />
              <div className="kpr-cta">
                <button type="button" className="btn btn-light" onClick={() => bukaSurvei(unit ? { unit: unit.slug, estate: unit.estate } : {})}>
                  <Icon name="calendar" size={18} />
                  {t(tx("Jadwalkan survei", "Book a viewing"))}
                </button>
                {unit && (
                  <Link href={`/unit/${unit.slug}`} className="btn btn-ghost-light">
                    {t(tx("Lihat unitnya", "See the home"))}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="kpr-result" aria-live="polite">
              <p className="kpr-label">{t(tx("Harga rumah yang masih wajar", "A home price that stays comfortable"))}</p>
              <p className="kpr-big display">{maksJuta > 0 ? hargaRingkas(maksJuta, lang) : "Rp 0"}</p>
              <p className="kpr-after">
                {t(tx("Cicilan dijaga paling banyak", "Instalments are capped at"))} <b>{rupiahRingkas(mampu.cicilanMaks, lang)}</b>
                {perBulan}, {t(tx(`sepertiga penghasilan dikurangi cicilan lain, dihitung dengan bunga ${floating}% supaya tetap aman setelah masa promo.`, `a third of income minus other instalments, worked out at ${floating}% so it stays safe after the promo period.`))}
              </p>
              {cocok.length > 0 ? (
                <>
                  <p className="kpr-label kpr-gap">{t(tx(`${cocok.length} tipe masuk anggaran`, `${cocok.length} ${cocok.length > 1 ? "types fit" : "type fits"} the budget`))}</p>
                  <ul className="kpr-fit">
                    {cocok.slice(0, 4).map((item) => (
                      <li key={item.slug}>
                        <Link href={`/unit/${item.slug}`}>
                          <img src={`/foto/${item.ext}-720.webp`} alt="" width={64} height={48} loading="lazy" />
                          <span>
                            <b>{item.name}</b>
                            <i>{estateOf(item).name}</i>
                          </span>
                          <em>{hargaRingkas(item.harga, lang)}</em>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="kpr-cta">
                    <button type="button" className="btn btn-light" onClick={() => terapkanFilter({ ...filterKosong, maks: maksJuta })}>
                      <Icon name="search" size={18} />
                      {t(tx("Lihat semuanya di pencarian", "See them all in search"))}
                    </button>
                  </div>
                </>
              ) : (
                <p className="kpr-none">
                  {t(tx("Belum ada tipe yang masuk. Tipe paling terjangkau saat ini adalah", "No type fits yet. The most affordable one right now is"))} {termurah.name} ({hargaRingkas(termurah.harga, lang)}),{" "}
                  {t(tx("yang butuh penghasilan sekitar", "which needs an income of about"))} {rupiahRingkas(simulasi({ harga: jutaKeRupiah(termurah.harga), dpPersen: dp, tenorTahun: tenor, bungaFix: floating, tahunFix: 0, bungaFloating: floating }).cicilanFloating / RASIO_CICILAN, lang)}
                  {perBulan}. {t(tx("Menaikkan uang muka atau memperpanjang tenor akan membantu.", "A larger down payment or a longer term will help."))}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
