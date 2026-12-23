"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Photo } from "@/components/Photo";
import { cities, estates } from "@/content/estates";
import { unitsOf } from "@/content/units";
import { angka, hargaRingkas } from "@/lib/format";
import { hargaMulai, ringkasan } from "@/lib/ringkas";
import { stokEstate } from "@/lib/siteplan";
import { tx } from "@/lib/types";

export function Stats() {
  const { lang, t } = useLang();
  const total = ringkasan();
  const items = [
    { value: String(total.perumahan), label: tx("perumahan pilihan", "hand-picked estates") },
    { value: String(total.tipe), label: tx("tipe rumah", "home types") },
    { value: angka(total.tersedia, lang), label: tx("kavling tersedia hari ini", "lots available today") },
    { value: hargaRingkas(total.mulai, lang), label: tx("harga mulai, termasuk PPN", "starting price, VAT included") },
  ];
  return (
    <section className="stats" aria-label={t(tx("Ringkasan", "At a glance"))}>
      <div className="wrap">
        <dl>
          {items.map((item) => (
            <div key={item.label.id}>
              <dd className="display">{item.value}</dd>
              <dt>{t(item.label)}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Estates() {
  const { lang, t } = useLang();
  return (
    <section className="section" id="perumahan">
      <div className="wrap">
        <header className="section-head">
          <div>
            <p className="eyebrow">{t(tx("Perumahan", "Estates"))}</p>
            <h2 className="display">
              {lang === "id" ? (
                <>
                  Enam kawasan, <em>enam karakter</em>.
                </>
              ) : (
                <>
                  Six estates, <em>six characters</em>.
                </>
              )}
            </h2>
          </div>
          <p>
            {t(
              tx(
                "Dari rumah pertama di Bekasi sampai vila berkolam di Serpong. Setiap perumahan punya halaman sendiri dengan site plan, fasilitas, akses, dan progres pembangunan.",
                "From a first home in Bekasi to a pool villa in Serpong. Each estate has its own page with a site plan, facilities, access, and build progress.",
              ),
            )}
          </p>
        </header>
        <div className="estate-grid">
          {estates.map((estate, index) => {
            const stok = stokEstate(estate.slug);
            const tipe = unitsOf(estate.slug);
            return (
              <Link key={estate.slug} href={`/perumahan/${estate.slug}`} className="estate-card" data-wide={index === 0 || index === 5 ? "" : undefined}>
                <div className="estate-photo">
                  <Photo k={estate.cover} alt={`${estate.name}, ${t(estate.area)}`} sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 40vw" />
                  <span className="chip chip-dark">{t(cities[estate.city])}</span>
                </div>
                <div className="estate-body">
                  <div>
                    <h3 className="display">{estate.name}</h3>
                    <p>{t(estate.tagline)}</p>
                  </div>
                  <span className="estate-go" aria-hidden="true">
                    <Icon name="arrow-up-right" size={18} />
                  </span>
                </div>
                <ul className="estate-meta">
                  <li>
                    <b>{hargaRingkas(hargaMulai(estate.slug), lang)}</b>
                    {t(tx("harga mulai", "starting price"))}
                  </li>
                  <li>
                    <b>{tipe.length}</b>
                    {t(tx("tipe rumah", "home types"))}
                  </li>
                  <li>
                    <b>{stok.tersedia}</b>
                    {t(tx("kavling tersedia", "lots available"))}
                  </li>
                </ul>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
