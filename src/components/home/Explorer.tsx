"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { UnitCard } from "@/components/UnitCard";
import { cities, estates } from "@/content/estates";
import { units } from "@/content/units";
import { hargaRingkas } from "@/lib/format";
import { ambilTitipan, PERISTIWA } from "@/lib/jembatan";
import { bacaFilter, cari, filterKosong, jumlahAktif, tulisFilter } from "@/lib/search";
import type { Filter, Urut } from "@/lib/search";
import { tx } from "@/lib/types";
import type { CityId, UnitStatus } from "@/lib/types";

const ANGGARAN = [1500, 2500, 3500, 5000, 7500];
const URUTAN: { id: Urut; label: { id: string; en: string } }[] = [
  { id: "harga-naik", label: tx("Harga terendah", "Lowest price") },
  { id: "harga-turun", label: tx("Harga tertinggi", "Highest price") },
  { id: "luas", label: tx("Tanah terluas", "Largest lot") },
  { id: "kamar", label: tx("Kamar terbanyak", "Most bedrooms") },
];

export function Explorer() {
  const { lang, t } = useLang();
  const [filter, setFilter] = useState<Filter>(filterKosong);
  const [open, setOpen] = useState(false);

  // Filter awal datang dari alamat halaman, atau dititipkan halaman lain.
  useEffect(() => {
    const titipan = ambilTitipan<Filter>(PERISTIWA.filter);
    setFilter(titipan ? { ...filterKosong, ...titipan } : bacaFilter(new URLSearchParams(window.location.search)));
    const onFilter = (event: Event) => setFilter({ ...filterKosong, ...(event as CustomEvent<Filter>).detail });
    window.addEventListener(PERISTIWA.filter, onFilter);
    return () => window.removeEventListener(PERISTIWA.filter, onFilter);
  }, []);

  const update = useCallback((patch: Partial<Filter>) => {
    setFilter((current) => {
      const next = { ...current, ...patch };
      // Perumahan yang dipilih harus berada di kota yang dipilih.
      if (patch.kota !== undefined && next.estate && next.kota && estates.find((estate) => estate.slug === next.estate)?.city !== next.kota) next.estate = "";
      const query = tulisFilter(next);
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
      return next;
    });
  }, []);

  const hasil = useMemo(() => cari(filter), [filter]);
  const aktif = jumlahAktif(filter);
  const pilihanEstate = filter.kota ? estates.filter((estate) => estate.city === filter.kota) : estates;

  return (
    <section className="section tone-sand" id="unit">
      <div className="wrap">
        <header className="section-head">
          <div>
            <p className="eyebrow">{t(tx("Cari unit", "Find a home"))}</p>
            <h2 className="display">
              {lang === "id" ? (
                <>
                  Tiga belas tipe, <em>satu saringan</em>.
                </>
              ) : (
                <>
                  Thirteen types, <em>one filter</em>.
                </>
              )}
            </h2>
          </div>
          <p>
            {t(
              tx(
                "Saring menurut kota, anggaran, dan jumlah kamar. Geser foto di tiap kartu untuk melihat interiornya, lalu simpan atau bandingkan sampai tiga unit.",
                "Filter by city, budget, and bedrooms. Swipe the photos on each card to see the interior, then save or compare up to three homes.",
              ),
            )}
          </p>
        </header>

        <div className="finder" data-open={open ? "" : undefined}>
          <div className="finder-top">
            <label className="finder-search">
              <Icon name="search" size={18} />
              <span className="sr">{t(tx("Cari nama tipe atau perumahan", "Search by type or estate name"))}</span>
              <input type="search" value={filter.q} onChange={(event) => update({ q: event.target.value })} placeholder={t(tx("Cari tipe atau perumahan, misalnya Sagara", "Search a type or estate, e.g. Sagara"))} maxLength={60} />
            </label>
            <button type="button" className="btn btn-line finder-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
              <Icon name="sliders" size={18} />
              Filter{aktif > 0 ? ` (${aktif})` : ""}
            </button>
            <label className="finder-sort">
              <span>{t(tx("Urutkan", "Sort"))}</span>
              <select value={filter.urut} onChange={(event) => update({ urut: event.target.value as Urut })}>
                {URUTAN.map((item) => (
                  <option key={item.id} value={item.id}>
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="finder-fields">
            <label className="field">
              <span>{t(tx("Kota", "City"))}</span>
              <select value={filter.kota} onChange={(event) => update({ kota: event.target.value as CityId | "" })}>
                <option value="">{t(tx("Semua kota", "All cities"))}</option>
                {Object.entries(cities).map(([id, name]) => (
                  <option key={id} value={id}>
                    {t(name)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t(tx("Perumahan", "Estate"))}</span>
              <select value={filter.estate} onChange={(event) => update({ estate: event.target.value })}>
                <option value="">{t(tx("Semua perumahan", "All estates"))}</option>
                {pilihanEstate.map((estate) => (
                  <option key={estate.slug} value={estate.slug}>
                    {estate.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t(tx("Anggaran", "Budget"))}</span>
              <select value={filter.maks} onChange={(event) => update({ maks: Number(event.target.value) })}>
                <option value={0}>{t(tx("Berapa saja", "Any"))}</option>
                {[...new Set([...ANGGARAN, filter.maks].filter(Boolean))]
                  .sort((a, b) => a - b)
                  .map((juta) => (
                    <option key={juta} value={juta}>
                      {t(tx("sampai", "up to"))} {hargaRingkas(juta, lang)}
                    </option>
                  ))}
              </select>
            </label>
            <fieldset className="seg">
              <legend>{t(tx("Kamar tidur", "Bedrooms"))}</legend>
              {[0, 2, 3, 4].map((kt) => (
                <button type="button" key={kt} aria-pressed={filter.kt === kt} onClick={() => update({ kt })}>
                  {kt === 0 ? t(tx("Semua", "Any")) : `${kt}+`}
                </button>
              ))}
            </fieldset>
            <fieldset className="seg">
              <legend>{t(tx("Lantai", "Floors"))}</legend>
              {[0, 1, 2, 3].map((lantai) => (
                <button type="button" key={lantai} aria-pressed={filter.lantai === lantai} onClick={() => update({ lantai })}>
                  {lantai === 0 ? t(tx("Semua", "Any")) : lantai}
                </button>
              ))}
            </fieldset>
            <fieldset className="seg">
              <legend>{t(tx("Status", "Status"))}</legend>
              {(["", "siap-huni", "indent"] as (UnitStatus | "")[]).map((status) => (
                <button type="button" key={status || "semua"} aria-pressed={filter.status === status} onClick={() => update({ status })}>
                  {status === "" ? t(tx("Semua", "Any")) : status === "siap-huni" ? t(tx("Siap huni", "Ready")) : "Indent"}
                </button>
              ))}
            </fieldset>
            <label className="check">
              <input type="checkbox" checked={filter.kolam} onChange={(event) => update({ kolam: event.target.checked })} />
              <span>{t(tx("Kolam pribadi", "Private pool"))}</span>
            </label>
          </div>
        </div>

        <div className="finder-status" aria-live="polite">
          <p>
            <b>{hasil.length}</b> {t(tx(`dari ${units.length} tipe cocok`, `of ${units.length} types match`))}
          </p>
          {aktif > 0 && (
            <button type="button" className="link" onClick={() => update({ ...filterKosong, urut: filter.urut })}>
              {t(tx("Hapus semua filter", "Clear all filters"))}
            </button>
          )}
        </div>

        {hasil.length > 0 ? (
          <div className="unit-grid">
            {hasil.map((unit) => (
              <UnitCard key={unit.slug} unit={unit} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <p className="display">{t(tx("Belum ada tipe yang cocok.", "No type matches yet."))}</p>
            <p>{t(tx("Coba naikkan anggaran atau kurangi satu syarat. Tipe termurah saat ini mulai", "Try raising the budget or dropping one requirement. The lowest price right now starts at"))} {hargaRingkas(Math.min(...units.map((unit) => unit.harga)), lang)}.</p>
            <button type="button" className="btn btn-primary" onClick={() => update({ ...filterKosong })}>
              {t(tx("Tampilkan semua tipe", "Show every type"))}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
