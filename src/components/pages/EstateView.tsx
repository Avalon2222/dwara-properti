"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Lightbox } from "@/components/Lightbox";
import { Photo } from "@/components/Photo";
import { SitePlan } from "@/components/SitePlan";
import { UnitCard } from "@/components/UnitCard";
import { cities, estates, facilities } from "@/content/estates";
import { unitsOf } from "@/content/units";
import { angka, hargaRingkas } from "@/lib/format";
import { bukaSurvei } from "@/lib/jembatan";
import { hargaMulai } from "@/lib/ringkas";
import { stokEstate } from "@/lib/siteplan";
import { tx } from "@/lib/types";
import type { Estate, FacilityId } from "@/lib/types";

const IKON: Record<FacilityId, string> = {
  keamanan: "shield",
  clubhouse: "home",
  kolam: "pool",
  gym: "bolt",
  taman: "tree",
  bermain: "sparkle",
  jogging: "compass",
  musala: "home",
  danau: "pool",
  smart: "key",
  kafe: "wallet",
  coworking: "doc",
  "listrik-bawah": "bolt",
  ev: "bolt",
};

export function EstateView({ estate }: { estate: Estate }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(-1);
  const tipe = unitsOf(estate.slug);
  const stok = stokEstate(estate.slug);
  const lain = estates.filter((item) => item.slug !== estate.slug);
  const slides = estate.gallery.map((item) => ({ foto: item.foto, title: t(item.caption), sub: `${estate.name} · ${t(estate.area)}` }));
  const terjauh = Math.max(...estate.access.map((item) => item.menit));

  return (
    <article className="page">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">{t(tx("Beranda", "Home"))}</Link>
          <Icon name="chevron" size={14} />
          <Link href="/#perumahan">{t(tx("Perumahan", "Estates"))}</Link>
          <Icon name="chevron" size={14} />
          <span aria-current="page">{estate.name}</span>
        </nav>

        <header className="page-head">
          <div>
            <p className="eyebrow">
              {t(cities[estate.city])} · {t(tx("sejak", "since"))} {estate.sejak}
            </p>
            <h1 className="display">{estate.name}</h1>
            <p className="page-sub">{t(estate.tagline)}</p>
          </div>
          <div className="page-actions">
            <button type="button" className="btn btn-clay" onClick={() => bukaSurvei({ estate: estate.slug })}>
              <Icon name="calendar" size={18} />
              {t(tx("Jadwalkan survei", "Book a viewing"))}
            </button>
            <a href="#siteplan" className="btn btn-line">
              {t(tx("Lihat site plan", "See the site plan"))}
            </a>
          </div>
        </header>

        <div className="shots" data-count={Math.min(4, estate.gallery.length)}>
          {estate.gallery.slice(0, 4).map((item, index) => (
            <button type="button" key={item.foto} onClick={() => setOpen(index)} aria-label={t(item.caption)}>
              <Photo k={item.foto} alt={t(item.caption)} sizes={index === 0 ? "(max-width: 900px) 92vw, 60vw" : "(max-width: 900px) 46vw, 30vw"} eager={index === 0} />
              <span>{t(item.caption)}</span>
            </button>
          ))}
        </div>

        <dl className="facts">
          <div>
            <dt>{t(tx("Harga mulai", "Starting price"))}</dt>
            <dd>{hargaRingkas(hargaMulai(estate.slug), lang)}</dd>
          </div>
          <div>
            <dt>{t(tx("Luas kawasan", "Estate size"))}</dt>
            <dd>{angka(estate.luasHa, lang, 1)} ha</dd>
          </div>
          <div>
            <dt>{t(tx("Total rumah", "Total homes"))}</dt>
            <dd>{angka(estate.totalUnit, lang)}</dd>
          </div>
          <div>
            <dt>{t(tx("Kavling tersedia", "Lots available"))}</dt>
            <dd>
              {stok.tersedia} <i>/ {stok.total}</i>
            </dd>
          </div>
          <div>
            <dt>{t(tx("Pengembang", "Developer"))}</dt>
            <dd className="facts-small">{estate.developer}</dd>
          </div>
        </dl>

        <section className="split">
          <div>
            <h2 className="display">{t(tx("Tentang kawasan", "About the estate"))}</h2>
          </div>
          <div>
            <p className="lede">{t(estate.about)}</p>
            <p className="promo">
              <Icon name="sparkle" size={20} />
              <span>
                <b>{t(tx("Promo bulan ini", "This month's offer"))}</b>
                {t(estate.promo)}
              </span>
            </p>
          </div>
        </section>

        <section className="block" id="siteplan">
          <header className="block-head">
            <p className="eyebrow">Site plan</p>
            <h2 className="display">{t(tx("Pilih kavling langsung dari petanya.", "Pick a lot straight from the map."))}</h2>
          </header>
          <SitePlan estate={estate.slug} />
        </section>

        <section className="block" id="tipe">
          <header className="block-head">
            <p className="eyebrow">{t(tx("Tipe rumah", "Home types"))}</p>
            <h2 className="display">{t(tx(`${tipe.length} tipe di ${estate.name}`, `${tipe.length} types at ${estate.name}`))}</h2>
          </header>
          <div className="unit-grid">
            {tipe.map((unit) => (
              <UnitCard key={unit.slug} unit={unit} />
            ))}
          </div>
        </section>

        <section className="block two-col">
          <div>
            <header className="block-head">
              <p className="eyebrow">{t(tx("Fasilitas", "Facilities"))}</p>
              <h2 className="display">{t(tx("Yang ada di dalam gerbang.", "What sits inside the gate."))}</h2>
            </header>
            <ul className="facilities">
              {estate.facilities.map((id) => (
                <li key={id}>
                  <span>
                    <Icon name={IKON[id]} size={20} />
                  </span>
                  <div>
                    <b>{t(facilities[id].name)}</b>
                    <p>{t(facilities[id].note)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <header className="block-head">
              <p className="eyebrow">{t(tx("Akses", "Access"))}</p>
              <h2 className="display">{t(tx("Seberapa dekat ke mana-mana.", "How close everything is."))}</h2>
            </header>
            <ul className="access">
              {estate.access.map((item) => (
                <li key={item.label.id}>
                  <span>{t(item.label)}</span>
                  <b>
                    {item.menit} {t(tx("menit", "min"))}
                  </b>
                  <i>{angka(item.km, lang, 1)} km</i>
                  <div aria-hidden="true">
                    <em style={{ width: `${(item.menit / terjauh) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="fine">{t(tx("Waktu tempuh dengan mobil di luar jam sibuk.", "Drive times outside peak hours."))}</p>

            <header className="block-head block-head-gap">
              <p className="eyebrow">{t(tx("Progres pembangunan", "Build progress"))}</p>
            </header>
            <ul className="progress">
              {estate.progress.map((item) => (
                <li key={item.label.id}>
                  <span>{t(item.label)}</span>
                  <b>{item.persen}%</b>
                  <div role="img" aria-label={`${t(item.label)}: ${item.persen}%`}>
                    <em style={{ width: `${item.persen}%` }} data-done={item.persen >= 100 ? "" : undefined} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="block">
          <header className="block-head">
            <p className="eyebrow">{t(tx("Perumahan lain", "Other estates"))}</p>
          </header>
          <ul className="others">
            {lain.map((item) => (
              <li key={item.slug}>
                <Link href={`/perumahan/${item.slug}`}>
                  <Photo k={item.cover} alt="" sizes="(max-width: 700px) 60vw, 20vw" />
                  <span>
                    <b>{item.name}</b>
                    <i>
                      {t(cities[item.city])} · {hargaRingkas(hargaMulai(item.slug), lang)}
                    </i>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {open >= 0 && <Lightbox slides={slides} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} />}
    </article>
  );
}
