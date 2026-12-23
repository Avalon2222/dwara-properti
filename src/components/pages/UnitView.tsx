"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FloorPlan } from "@/components/FloorPlan";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Lightbox } from "@/components/Lightbox";
import { Photo } from "@/components/Photo";
import { CompareToggle, FavButton, UnitCard } from "@/components/UnitCard";
import { kprDefault } from "@/content/site";
import { units } from "@/content/units";
import { angka, hargaRingkas, jutaKeRupiah, rupiahPenuh, rupiahRingkas } from "@/lib/format";
import { bukaKpr, bukaSurvei } from "@/lib/jembatan";
import { BATAS, simulasi } from "@/lib/kpr";
import { estateOf, jumlahKamar, labelStatus } from "@/lib/ringkas";
import { sitePlan, stokUnit } from "@/lib/siteplan";
import { tx } from "@/lib/types";
import type { Unit } from "@/lib/types";

export function UnitView({ unit }: { unit: Unit }) {
  const { lang, t } = useLang();
  const estate = estateOf(unit);
  const stok = stokUnit(unit.slug);
  const [open, setOpen] = useState(-1);
  const [dp, setDp] = useState(kprDefault.dpPersen);
  const [tenor, setTenor] = useState(kprDefault.tenorTahun);
  const [disalin, setDisalin] = useState(false);

  const photos = useMemo(() => [{ foto: unit.ext, name: tx("Tampak luar", "Exterior"), note: unit.ringkas }, ...unit.rooms.map((room) => ({ foto: room.foto, name: room.name, note: room.note }))], [unit]);
  const slides = photos.map((photo) => ({ foto: photo.foto, title: t(photo.name), sub: `${unit.name} · ${estate.name}`, note: t(photo.note) }));
  const hasil = simulasi({ harga: jutaKeRupiah(unit.harga), ...kprDefault, dpPersen: dp, tenorTahun: tenor });
  const kavling = (sitePlan(unit.estate)?.lots ?? []).filter((lot) => lot.unit === unit.slug && lot.status === "tersedia").sort((a, b) => a.harga - b.harga || a.id.localeCompare(b.id));
  const mirip = units
    .filter((item) => item.slug !== unit.slug)
    .sort((a, b) => Math.abs(a.harga - unit.harga) - Math.abs(b.harga - unit.harga))
    .slice(0, 3);

  const bagikan = async () => {
    const data = { title: `${unit.name} · ${estate.name}`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        setDisalin(true);
        window.setTimeout(() => setDisalin(false), 2200);
      }
    } catch {
      // Pengunjung menutup dialog berbagi.
    }
  };

  const spek = [
    { icon: "area", label: tx("Luas tanah", "Land"), value: `${unit.lt} m²` },
    { icon: "home", label: tx("Luas bangunan", "Building"), value: `${unit.lb} m²` },
    { icon: "bed", label: tx("Kamar tidur", "Bedrooms"), value: unit.ktPlus ? `${unit.kt} + ${unit.ktPlus}` : String(unit.kt) },
    { icon: "bath", label: tx("Kamar mandi", "Bathrooms"), value: String(unit.km) },
    { icon: "layers", label: tx("Lantai", "Floors"), value: String(unit.lantai) },
    { icon: "car", label: tx("Carport", "Carport"), value: `${unit.carport} ${t(tx("mobil", unit.carport > 1 ? "cars" : "car"))}` },
    { icon: "bolt", label: tx("Daya listrik", "Power"), value: `${angka(unit.daya, lang)} VA` },
    { icon: "compass", label: tx("Arah hadap", "Facing"), value: t(unit.hadap) },
  ];

  return (
    <article className="page">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">{t(tx("Beranda", "Home"))}</Link>
          <Icon name="chevron" size={14} />
          <Link href={`/perumahan/${estate.slug}`}>{estate.name}</Link>
          <Icon name="chevron" size={14} />
          <span aria-current="page">{unit.name}</span>
        </nav>

        <header className="page-head">
          <div>
            <p className="eyebrow">
              {estate.name} · {t(estate.area)}
            </p>
            <h1 className="display">{unit.name}</h1>
            <p className="page-sub">{t(unit.ringkas)}</p>
          </div>
          <div className="page-actions">
            <span className="tool">
              <FavButton slug={unit.slug} name={unit.name} />
            </span>
            <CompareToggle slug={unit.slug} />
            <button type="button" className="cmp" onClick={bagikan}>
              <Icon name={disalin ? "check" : "share"} size={16} />
              {disalin ? t(tx("Tautan disalin", "Link copied")) : t(tx("Bagikan", "Share"))}
            </button>
          </div>
        </header>

        <div className="shots shots-unit" data-count={Math.min(5, photos.length)}>
          {photos.slice(0, 5).map((photo, index) => (
            <button type="button" key={photo.foto} onClick={() => setOpen(index)} aria-label={t(photo.name)}>
              <Photo k={photo.foto} alt={`${unit.name}, ${t(photo.name)}`} sizes={index === 0 ? "(max-width: 900px) 92vw, 56vw" : "(max-width: 900px) 46vw, 24vw"} eager={index === 0} />
              <span>{t(photo.name)}</span>
              {index === 4 && photos.length > 5 && <em>+{photos.length - 5}</em>}
            </button>
          ))}
        </div>

        <div className="unit-layout">
          <div className="unit-main">
            <ul className="spec-grid">
              {spek.map((item) => (
                <li key={item.label.id}>
                  <Icon name={item.icon} size={22} />
                  <span>{t(item.label)}</span>
                  <b>{item.value}</b>
                </li>
              ))}
            </ul>

            <section className="block">
              <header className="block-head">
                <p className="eyebrow">{t(tx("Yang membuatnya berbeda", "What sets it apart"))}</p>
              </header>
              <ul className="checks">
                {unit.unggulan.map((item) => (
                  <li key={item.id}>
                    <Icon name="check" size={18} />
                    {t(item)}
                  </li>
                ))}
                {unit.kolam && !unit.unggulan.some((item) => /kolam/i.test(item.id)) && (
                  <li>
                    <Icon name="check" size={18} />
                    {t(tx("Kolam renang pribadi", "A private swimming pool"))}
                  </li>
                )}
              </ul>
            </section>

            <section className="block" id="ruang">
              <header className="block-head">
                <p className="eyebrow">{t(tx("Ruang demi ruang", "Room by room"))}</p>
                <h2 className="display">{t(tx("Interiornya.", "The interior."))}</h2>
              </header>
              <ul className="rooms">
                {unit.rooms.map((room, index) => (
                  <li key={room.foto}>
                    <button type="button" onClick={() => setOpen(index + 1)} aria-label={t(room.name)}>
                      <Photo k={room.foto} alt={`${t(room.name)}, ${unit.name}`} sizes="(max-width: 700px) 92vw, 34vw" />
                    </button>
                    <div>
                      <h3 className="display">{t(room.name)}</h3>
                      <p>{t(room.note)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="block" id="denah">
              <header className="block-head">
                <p className="eyebrow">{t(tx("Denah interaktif", "Interactive floor plan"))}</p>
                <h2 className="display">{t(tx("Arahkan ke ruang untuk melihat ukurannya.", "Point at a room to see its size."))}</h2>
              </header>
              <FloorPlan unit={unit} />
            </section>

            <section className="block" id="kavling">
              <header className="block-head">
                <p className="eyebrow">{t(tx("Ketersediaan", "Availability"))}</p>
                <h2 className="display">{t(tx(`${stok.tersedia} dari ${stok.total} kavling masih tersedia.`, `${stok.tersedia} of ${stok.total} lots are still available.`))}</h2>
              </header>
              <div className="stock-bar" role="img" aria-label={t(tx(`${stok.tersedia} tersedia, ${stok.dipesan} dipesan, ${stok.terjual} terjual`, `${stok.tersedia} available, ${stok.dipesan} reserved, ${stok.terjual} sold`))}>
                <i data-status="terjual" style={{ flexGrow: stok.terjual }} />
                <i data-status="dipesan" style={{ flexGrow: stok.dipesan }} />
                <i data-status="tersedia" style={{ flexGrow: stok.tersedia }} />
              </div>
              <ul className="stock-legend">
                <li data-status="terjual">
                  <i /> {t(tx("Terjual", "Sold"))} <b>{stok.terjual}</b>
                </li>
                <li data-status="dipesan">
                  <i /> {t(tx("Dipesan", "Reserved"))} <b>{stok.dipesan}</b>
                </li>
                <li data-status="tersedia">
                  <i /> {t(tx("Tersedia", "Available"))} <b>{stok.tersedia}</b>
                </li>
              </ul>
              <div className="lots">
                {kavling.slice(0, 6).map((lot) => (
                  <div key={lot.id}>
                    <b>{lot.id}</b>
                    <span>
                      {lot.lt} m²{lot.hook ? ` · ${t(tx("hook", "corner"))}` : ""}
                      {lot.tepi ? ` · ${t(tx("tepi taman", "park side"))}` : ""}
                    </span>
                    <em>{hargaRingkas(lot.harga, lang)}</em>
                  </div>
                ))}
              </div>
              <Link href={`/perumahan/${estate.slug}#siteplan`} className="link">
                {t(tx("Lihat posisinya di site plan", "See them on the site plan"))}
                <Icon name="arrow" size={16} />
              </Link>
            </section>
          </div>

          <aside className="buy">
            <div className="buy-card">
              <span className={`chip ${unit.status === "siap-huni" ? "chip-ok" : "chip-warn"}`}>{labelStatus(unit, lang)}</span>
              <p className="buy-price display">{hargaRingkas(unit.harga, lang)}</p>
              <p className="buy-note">
                {t(tx("Sudah termasuk PPN", "VAT included"))} · {jumlahKamar(unit, lang)} · {unit.lt}/{unit.lb} m²
              </p>
              <div className="buy-kpr">
                <p className="buy-label">{t(tx("Perkiraan cicilan", "Estimated instalment"))}</p>
                <p className="buy-monthly">
                  {rupiahPenuh(Math.round(hasil.cicilanFix / 1000) * 1000, lang)}
                  <span>{t(tx("/bulan", "/month"))}</span>
                </p>
                <label className="slider">
                  <span>
                    {t(tx("Uang muka", "Down payment"))}
                    <b>
                      {dp}% · {rupiahRingkas(hasil.dp, lang)}
                    </b>
                  </span>
                  <input type="range" min={BATAS.dpMin} max={BATAS.dpMax} step={5} value={dp} onChange={(event) => setDp(Number(event.target.value))} style={{ ["--fill" as string]: `${((dp - BATAS.dpMin) / (BATAS.dpMax - BATAS.dpMin)) * 100}%` }} />
                </label>
                <label className="slider">
                  <span>
                    {t(tx("Jangka waktu", "Loan term"))}
                    <b>
                      {tenor} {t(tx("tahun", "years"))}
                    </b>
                  </span>
                  <input type="range" min={BATAS.tenorMin} max={BATAS.tenorMax} step={1} value={tenor} onChange={(event) => setTenor(Number(event.target.value))} style={{ ["--fill" as string]: `${((tenor - BATAS.tenorMin) / (BATAS.tenorMax - BATAS.tenorMin)) * 100}%` }} />
                </label>
                <p className="fine">
                  {t(tx(`Bunga tetap ${kprDefault.bungaFix}% selama ${kprDefault.tahunFix} tahun, lalu sekitar`, `Fixed at ${kprDefault.bungaFix}% for ${kprDefault.tahunFix} years, then about`))} {rupiahRingkas(hasil.cicilanFloating, lang)}
                  {t(tx("/bulan. Asumsi simulasi, bukan penawaran bank.", "/month. Simulation assumptions, not a bank offer."))}
                </p>
              </div>
              <button type="button" className="btn btn-clay" onClick={() => bukaSurvei({ estate: unit.estate, unit: unit.slug })}>
                <Icon name="calendar" size={18} />
                {t(tx("Jadwalkan survei", "Book a viewing"))}
              </button>
              <button type="button" className="btn btn-line" onClick={() => bukaKpr({ unit: unit.slug, dp, tenor })}>
                {t(tx("Simulasi KPR lengkap", "Full mortgage breakdown"))}
              </button>
            </div>
          </aside>
        </div>

        <section className="block">
          <header className="block-head">
            <p className="eyebrow">{t(tx("Di kisaran harga yang sama", "In the same price range"))}</p>
            <h2 className="display">{t(tx("Tipe lain yang mungkin cocok.", "Other types that may suit you."))}</h2>
          </header>
          <div className="unit-grid">
            {mirip.map((item) => (
              <UnitCard key={item.slug} unit={item} />
            ))}
          </div>
        </section>
      </div>

      <div className="buy-bar">
        <div>
          <b>{hargaRingkas(unit.harga, lang)}</b>
          <span>
            {rupiahRingkas(hasil.cicilanFix, lang)}
            {t(tx("/bln", "/mo"))}
          </span>
        </div>
        <button type="button" className="btn btn-clay" onClick={() => bukaSurvei({ estate: unit.estate, unit: unit.slug })}>
          {t(tx("Jadwalkan survei", "Book a viewing"))}
        </button>
      </div>
      {open >= 0 && <Lightbox slides={slides} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} />}
    </article>
  );
}
