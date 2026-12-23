"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Photo } from "@/components/Photo";
import { MAKS_BANDING, useStore } from "@/components/Store";
import { hargaRingkas, rupiahRingkas } from "@/lib/format";
import { cicilanAwal, estateOf, jumlahKamar, labelStatus } from "@/lib/ringkas";
import { stokUnit } from "@/lib/siteplan";
import { tx } from "@/lib/types";
import type { Unit } from "@/lib/types";

export function FavButton({ slug, name }: { slug: string; name: string }) {
  const { t } = useLang();
  const { favs, toggleFav } = useStore();
  const on = favs.includes(slug);
  return (
    <button
      type="button"
      className="fav"
      aria-pressed={on}
      aria-label={on ? t(tx(`Hapus ${name} dari simpanan`, `Remove ${name} from saved`)) : t(tx(`Simpan ${name}`, `Save ${name}`))}
      onClick={() => toggleFav(slug)}
    >
      <Icon name="heart" size={18} fill={on} />
    </button>
  );
}

export function CompareToggle({ slug }: { slug: string }) {
  const { t } = useLang();
  const { compare, toggleCompare } = useStore();
  const [full, setFull] = useState(false);
  const on = compare.includes(slug);
  return (
    <button
      type="button"
      className="cmp"
      aria-pressed={on}
      onClick={() => {
        const ok = toggleCompare(slug);
        setFull(!ok);
        if (!ok) window.setTimeout(() => setFull(false), 2200);
      }}
    >
      <Icon name={on ? "check" : "scale"} size={16} />
      {full ? t(tx(`Maksimal ${MAKS_BANDING} unit`, `Up to ${MAKS_BANDING} homes`)) : on ? t(tx("Dibandingkan", "Comparing")) : t(tx("Bandingkan", "Compare"))}
    </button>
  );
}

export function UnitCard({ unit, eager = false }: { unit: Unit; eager?: boolean }) {
  const { lang, t } = useLang();
  const estate = estateOf(unit);
  const stok = stokUnit(unit.slug);
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const photos = [{ foto: unit.ext, name: tx("Tampak luar", "Exterior") }, ...unit.rooms.map((room) => ({ foto: room.foto, name: room.name }))];
  const href = `/unit/${unit.slug}`;

  const go = (step: number) => {
    const el = strip.current;
    if (!el) return;
    const next = Math.max(0, Math.min(photos.length - 1, index + step));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <article className="unit-card">
      <div className="unit-media">
        <div
          className="unit-strip"
          ref={strip}
          onScroll={(event) => {
            const el = event.currentTarget;
            setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
        >
          {photos.map((photo, i) => (
            <Link href={href} key={photo.foto} tabIndex={i === 0 ? 0 : -1} aria-label={`${unit.name}, ${t(photo.name)}`}>
              <Photo k={photo.foto} alt={`${unit.name} ${estate.name}, ${t(photo.name)}`} sizes="(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 30vw" eager={eager && i === 0} />
            </Link>
          ))}
        </div>
        <div className="unit-tags">
          <span className={`chip ${unit.status === "siap-huni" ? "chip-ok" : "chip-warn"}`}>{labelStatus(unit, lang)}</span>
          {unit.kolam && <span className="chip chip-dark">{t(tx("Kolam pribadi", "Private pool"))}</span>}
        </div>
        <FavButton slug={unit.slug} name={unit.name} />
        <button type="button" className="unit-nav unit-prev" aria-label={t(tx("Foto sebelumnya", "Previous photo"))} onClick={() => go(-1)} disabled={index === 0}>
          <Icon name="chevron" size={16} />
        </button>
        <button type="button" className="unit-nav unit-next" aria-label={t(tx("Foto berikutnya", "Next photo"))} onClick={() => go(1)} disabled={index === photos.length - 1}>
          <Icon name="chevron" size={16} />
        </button>
        <span className="unit-room">{t(photos[index]?.name ?? photos[0].name)}</span>
        <span className="unit-dots" aria-hidden="true">
          {photos.map((photo, i) => (
            <i key={photo.foto} data-on={i === index ? "" : undefined} />
          ))}
        </span>
      </div>
      <div className="unit-body">
        <p className="unit-place">
          {estate.name} · {t(estate.area)}
        </p>
        <h3 className="display">
          <Link href={href}>{unit.name}</Link>
        </h3>
        <p className="unit-price">
          <b>{hargaRingkas(unit.harga, lang)}</b>
          <span>
            {t(tx("cicilan mulai", "from"))} {rupiahRingkas(cicilanAwal(unit), lang)}
            {t(tx("/bln", "/mo"))}
          </span>
        </p>
        <ul className="unit-specs">
          <li>
            <Icon name="bed" size={17} />
            {jumlahKamar(unit, lang)}
          </li>
          <li>
            <Icon name="bath" size={17} />
            {unit.km} {t(tx("KM", unit.km > 1 ? "baths" : "bath"))}
          </li>
          <li>
            <Icon name="area" size={17} />
            {unit.lt} m²
          </li>
          <li>
            <Icon name="home" size={17} />
            {unit.lb} m²
          </li>
          <li>
            <Icon name="layers" size={17} />
            {unit.lantai} {t(tx("lt", unit.lantai > 1 ? "floors" : "floor"))}
          </li>
        </ul>
        <div className="unit-foot">
          <span className="unit-stock" data-low={stok.tersedia <= 4 ? "" : undefined}>
            <i aria-hidden="true" />
            {stok.tersedia} {t(tx("kavling tersedia", stok.tersedia === 1 ? "lot available" : "lots available"))}
          </span>
          <CompareToggle slug={unit.slug} />
        </div>
      </div>
    </article>
  );
}
