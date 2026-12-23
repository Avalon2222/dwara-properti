"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { cities } from "@/content/estates";
import { units } from "@/content/units";
import { Film } from "@/film/Film";
import { heroScene } from "@/film/scenes";
import { hargaRingkas } from "@/lib/format";
import { terapkanFilter } from "@/lib/jembatan";
import { filterKosong } from "@/lib/search";
import { tx } from "@/lib/types";
import type { CityId } from "@/lib/types";

const ANGGARAN = [1500, 2500, 3500, 5000, 7500];

function Lead() {
  const { lang, t } = useLang();
  const [kota, setKota] = useState("");
  const [maks, setMaks] = useState(0);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    terapkanFilter({ ...filterKosong, kota: kota as CityId | "", maks });
  };

  return (
    <div className="hero-lead">
      <p className="eyebrow">{t(tx("Jabodetabek dan Bandung · 6 perumahan", "Greater Jakarta and Bandung · 6 estates"))}</p>
      <h1 className="display hero-title">
        {lang === "id" ? (
          <>
            Enam perumahan pilihan. <em>Satu pintu</em> untuk menemukannya.
          </>
        ) : (
          <>
            Six hand-picked estates. <em>One door</em> to find yours.
          </>
        )}
      </h1>
      <p className="hero-sub">
        {t(
          tx(
            "Kami mendatangi, mengukur, dan memeriksa setiap perumahan sebelum memasarkannya. Harga, denah, stok kavling, dan hitungan KPR ditampilkan terbuka.",
            "We visit, measure, and vet every estate before listing it. Prices, floor plans, lot stock, and mortgage maths are all out in the open.",
          ),
        )}
      </p>
      <form className="hero-search" onSubmit={submit}>
        <label>
          <span>{t(tx("Lokasi", "Location"))}</span>
          <select value={kota} onChange={(event) => setKota(event.target.value)}>
            <option value="">{t(tx("Semua kota", "All cities"))}</option>
            {Object.entries(cities).map(([id, name]) => (
              <option key={id} value={id}>
                {t(name)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{t(tx("Anggaran", "Budget"))}</span>
          <select value={maks} onChange={(event) => setMaks(Number(event.target.value))}>
            <option value={0}>{t(tx("Berapa saja", "Any"))}</option>
            {ANGGARAN.map((juta) => (
              <option key={juta} value={juta}>
                {t(tx("sampai", "up to"))} {hargaRingkas(juta, lang)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-clay">
          <Icon name="search" size={18} />
          {t(tx("Cari unit", "Search"))}
        </button>
      </form>
      <p className="hero-scroll">
        <i aria-hidden="true" />
        {t(tx("Gulir untuk masuk ke salah satu rumah", "Scroll to step inside one of the homes"))}
      </p>
    </div>
  );
}

function Tail() {
  const { lang, t } = useLang();
  return (
    <div className="hero-lead">
      <p className="eyebrow">Kayana Terrace · Tipe Teras</p>
      <h2 className="display hero-title">
        {lang === "id" ? (
          <>
            Itu baru satu rumah. Masih ada <em>{units.length - 1} tipe</em> lain.
          </>
        ) : (
          <>
            That was one home. There are <em>{units.length - 1} more</em> to see.
          </>
        )}
      </h2>
      <p className="hero-sub">
        {t(
          tx(
            "Setiap tipe punya galeri interior, denah interaktif, stok kavling, dan simulasi cicilannya sendiri.",
            "Every type comes with its own interior gallery, interactive floor plan, lot stock, and instalment estimate.",
          ),
        )}
      </p>
      <div className="hero-cta">
        <Link href="/#unit" className="btn btn-primary">
          {t(tx("Lihat semua unit", "See every home"))}
          <Icon name="arrow-down" size={18} />
        </Link>
        <Link href="/unit/kayana-teras" className="btn btn-line">
          {t(tx("Detail Tipe Teras", "Tipe Teras details"))}
        </Link>
      </div>
    </div>
  );
}

export function Hero() {
  return <Film scene={heroScene} layout="hero" lead={<Lead />} tail={<Tail />} />;
}
