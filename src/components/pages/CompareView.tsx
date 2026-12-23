"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Photo } from "@/components/Photo";
import { MAKS_BANDING, useStore } from "@/components/Store";
import { UnitCard } from "@/components/UnitCard";
import { unitBySlug, units } from "@/content/units";
import { angka, hargaRingkas, rupiahRingkas } from "@/lib/format";
import { cicilanAwal, estateOf, jumlahKamar, labelStatus } from "@/lib/ringkas";
import { stokUnit } from "@/lib/siteplan";
import { tx } from "@/lib/types";
import type { Text, Unit } from "@/lib/types";

type Baris = { label: Text; nilai: (unit: Unit) => ReactNode; angka?: (unit: Unit) => number; terbaik?: "rendah" | "tinggi" };

export function CompareView() {
  const { lang, t } = useLang();
  const { compare, ready, toggleCompare } = useStore();
  const [tamu, setTamu] = useState<string[] | null>(null);

  // Tautan berbagi: /bandingkan?u=kayana-teras,kayana-loft
  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get("u");
    if (u) {
      const daftar = u.split(",").filter((slug) => unitBySlug(slug)).slice(0, MAKS_BANDING);
      if (daftar.length) setTamu(daftar);
    }
  }, []);

  const slugs = tamu ?? compare;
  const pilihan = slugs.map((slug) => unitBySlug(slug)).filter((unit): unit is Unit => Boolean(unit));
  const sisa = units.filter((unit) => !slugs.includes(unit.slug));

  const tambah = (slug: string) => {
    if (!slug) return;
    if (tamu) setTamu([...tamu, slug].slice(0, MAKS_BANDING));
    else toggleCompare(slug);
  };
  const buang = (slug: string) => {
    if (tamu) setTamu(tamu.filter((item) => item !== slug));
    else toggleCompare(slug);
  };

  const baris: Baris[] = [
    { label: tx("Harga", "Price"), nilai: (unit) => hargaRingkas(unit.harga, lang), angka: (unit) => unit.harga, terbaik: "rendah" },
    { label: tx("Cicilan mulai", "Instalments from"), nilai: (unit) => `${rupiahRingkas(cicilanAwal(unit), lang)}${t(tx("/bln", "/mo"))}`, angka: cicilanAwal, terbaik: "rendah" },
    { label: tx("Harga per m² bangunan", "Price per m² built"), nilai: (unit) => rupiahRingkas((unit.harga * 1_000_000) / unit.lb, lang), angka: (unit) => unit.harga / unit.lb, terbaik: "rendah" },
    { label: tx("Luas tanah", "Land"), nilai: (unit) => `${unit.lt} m²`, angka: (unit) => unit.lt, terbaik: "tinggi" },
    { label: tx("Luas bangunan", "Building"), nilai: (unit) => `${unit.lb} m²`, angka: (unit) => unit.lb, terbaik: "tinggi" },
    { label: tx("Kamar tidur", "Bedrooms"), nilai: (unit) => jumlahKamar(unit, lang), angka: (unit) => unit.kt + unit.ktPlus, terbaik: "tinggi" },
    { label: tx("Kamar mandi", "Bathrooms"), nilai: (unit) => unit.km, angka: (unit) => unit.km, terbaik: "tinggi" },
    { label: tx("Lantai", "Floors"), nilai: (unit) => unit.lantai },
    { label: tx("Carport", "Carport"), nilai: (unit) => `${unit.carport} ${t(tx("mobil", unit.carport > 1 ? "cars" : "car"))}`, angka: (unit) => unit.carport, terbaik: "tinggi" },
    { label: tx("Daya listrik", "Power"), nilai: (unit) => `${angka(unit.daya, lang)} VA` },
    { label: tx("Kolam pribadi", "Private pool"), nilai: (unit) => (unit.kolam ? t(tx("Ada", "Yes")) : "–") },
    { label: tx("Status", "Status"), nilai: (unit) => labelStatus(unit, lang) },
    { label: tx("Arah hadap", "Facing"), nilai: (unit) => t(unit.hadap) },
    { label: tx("Kavling tersedia", "Lots available"), nilai: (unit) => stokUnit(unit.slug).tersedia, angka: (unit) => stokUnit(unit.slug).tersedia, terbaik: "tinggi" },
  ];

  const unggul = (item: Baris, unit: Unit) => {
    if (!item.angka || !item.terbaik || pilihan.length < 2) return false;
    const semua = pilihan.map(item.angka);
    const target = item.terbaik === "rendah" ? Math.min(...semua) : Math.max(...semua);
    return item.angka(unit) === target && semua.filter((nilai) => nilai === target).length < semua.length;
  };

  return (
    <article className="page">
      <div className="wrap">
        <header className="page-head">
          <div>
            <p className="eyebrow">{t(tx("Bandingkan unit", "Compare homes"))}</p>
            <h1 className="display">{t(tx("Berdampingan, angka demi angka.", "Side by side, number by number."))}</h1>
            <p className="page-sub">{t(tx(`Pilih sampai ${MAKS_BANDING} tipe. Nilai terbaik di tiap baris diberi tanda.`, `Pick up to ${MAKS_BANDING} types. The best value in each row is marked.`))}</p>
          </div>
        </header>

        {!ready && !tamu ? null : pilihan.length === 0 ? (
          <>
            <div className="empty">
              <p className="display">{t(tx("Belum ada unit yang dipilih.", "No homes selected yet."))}</p>
              <p>{t(tx("Tekan tombol Bandingkan di kartu unit mana pun, atau mulai dari tiga tipe di bawah ini.", "Press Compare on any home card, or start with the three types below."))}</p>
              <Link href="/#unit" className="btn btn-primary">
                {t(tx("Cari unit", "Find a home"))}
              </Link>
            </div>
            <div className="unit-grid block">
              {units.slice(0, 3).map((unit) => (
                <UnitCard key={unit.slug} unit={unit} />
              ))}
            </div>
          </>
        ) : (
          <div className="cmp-scroll">
            <table className="cmp-table" style={{ ["--n" as string]: pilihan.length + (pilihan.length < MAKS_BANDING ? 1 : 0) }}>
              <thead>
                <tr>
                  <td />
                  {pilihan.map((unit) => (
                    <th key={unit.slug} scope="col">
                      <div className="cmp-head">
                        <Link href={`/unit/${unit.slug}`} className="cmp-photo">
                          <Photo k={unit.ext} alt={`${unit.name}, ${estateOf(unit).name}`} sizes="(max-width: 700px) 60vw, 26vw" />
                        </Link>
                        <button type="button" className="cmp-remove" aria-label={t(tx(`Keluarkan ${unit.name}`, `Remove ${unit.name}`))} onClick={() => buang(unit.slug)}>
                          <Icon name="close" size={16} />
                        </button>
                        <span>{estateOf(unit).name}</span>
                        <Link href={`/unit/${unit.slug}`} className="display">
                          {unit.name}
                        </Link>
                      </div>
                    </th>
                  ))}
                  {pilihan.length < MAKS_BANDING && (
                    <th scope="col">
                      <label className="cmp-add">
                        <Icon name="plus" size={22} />
                        <span>{t(tx("Tambah tipe", "Add a type"))}</span>
                        <select value="" onChange={(event) => tambah(event.target.value)} aria-label={t(tx("Tambah tipe untuk dibandingkan", "Add a type to compare"))}>
                          <option value="">{t(tx("Pilih tipe", "Choose a type"))}</option>
                          {sisa.map((unit) => (
                            <option key={unit.slug} value={unit.slug}>
                              {estateOf(unit).name} · {unit.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {baris.map((item) => (
                  <tr key={item.label.id}>
                    <th scope="row">{t(item.label)}</th>
                    {pilihan.map((unit) => (
                      <td key={unit.slug} data-best={unggul(item, unit) ? "" : undefined}>
                        {item.nilai(unit)}
                        {unggul(item, unit) && (
                          <span className="cmp-best">
                            <Icon name="check" size={13} />
                            <span className="sr">{t(tx("terbaik", "best"))}</span>
                          </span>
                        )}
                      </td>
                    ))}
                    {pilihan.length < MAKS_BANDING && <td />}
                  </tr>
                ))}
                <tr>
                  <th scope="row" />
                  {pilihan.map((unit) => (
                    <td key={unit.slug}>
                      <Link href={`/unit/${unit.slug}`} className="btn btn-primary btn-sm">
                        {t(tx("Lihat unit", "See the home"))}
                      </Link>
                    </td>
                  ))}
                  {pilihan.length < MAKS_BANDING && <td />}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </article>
  );
}

export function FavView() {
  const { t } = useLang();
  const { favs, ready } = useStore();
  const pilihan = favs.map((slug) => unitBySlug(slug)).filter((unit): unit is Unit => Boolean(unit));
  return (
    <article className="page">
      <div className="wrap">
        <header className="page-head">
          <div>
            <p className="eyebrow">{t(tx("Unit tersimpan", "Saved homes"))}</p>
            <h1 className="display">{t(tx("Daftar pendek Anda.", "Your shortlist."))}</h1>
            <p className="page-sub">{t(tx("Tersimpan di peramban ini saja, tanpa perlu membuat akun.", "Kept in this browser only, with no account needed."))}</p>
          </div>
        </header>
        {!ready ? null : pilihan.length === 0 ? (
          <div className="empty">
            <p className="display">{t(tx("Belum ada yang disimpan.", "Nothing saved yet."))}</p>
            <p>{t(tx("Tekan ikon hati di kartu unit untuk menyimpannya di sini.", "Press the heart on any home card to keep it here."))}</p>
            <Link href="/#unit" className="btn btn-primary">
              {t(tx("Cari unit", "Find a home"))}
            </Link>
          </div>
        ) : (
          <div className="unit-grid">
            {pilihan.map((unit) => (
              <UnitCard key={unit.slug} unit={unit} />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
