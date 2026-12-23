"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Lightbox } from "@/components/Lightbox";
import type { Slide } from "@/components/Lightbox";
import { Photo } from "@/components/Photo";
import { roomNames, units } from "@/content/units";
import { estateOf } from "@/lib/ringkas";
import { tx } from "@/lib/types";
import type { RoomKind } from "@/lib/types";

const TAB: RoomKind[] = ["keluarga", "dapur", "makan", "tidur", "mandi", "teras"];
const AWAL = 12;

// Diselang-seling antarperumahan supaya galeri tidak dipenuhi satu rumah saja.
const semua = (() => {
  const perUnit = units.map((unit) => unit.rooms.map((room) => ({ unit, room })));
  const hasil: { unit: (typeof units)[number]; room: (typeof units)[number]["rooms"][number] }[] = [];
  const terpakai = new Set<string>();
  const putaran = Math.max(...perUnit.map((list) => list.length));
  for (let i = 0; i < putaran; i++) {
    perUnit.forEach((list, j) => {
      // Tiap rumah mulai dari ruang yang berbeda, supaya jenis ruangnya juga berselang-seling.
      const item = list[(i + j) % list.length];
      if (i < list.length && !terpakai.has(item.room.foto)) {
        terpakai.add(item.room.foto);
        hasil.push(item);
      }
    });
  }
  for (const list of perUnit) for (const item of list) if (!terpakai.has(item.room.foto)) hasil.push(item);
  return hasil;
})();

export function Interiors() {
  const { lang, t } = useLang();
  const [tab, setTab] = useState<RoomKind | "">("");
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(-1);

  const items = useMemo(() => (tab ? semua.filter((item) => item.room.kind === tab) : semua), [tab]);
  const shown = more ? items : items.slice(0, AWAL);
  const slides: Slide[] = useMemo(
    () =>
      items.map(({ unit, room }) => ({
        foto: room.foto,
        title: room.name[lang],
        sub: `${unit.name} · ${estateOf(unit).name}`,
        note: room.note[lang],
        href: `/unit/${unit.slug}`,
      })),
    [items, lang],
  );

  return (
    <section className="section" id="interior">
      <div className="wrap">
        <header className="section-head">
          <div>
            <p className="eyebrow">{t(tx("Galeri interior", "Interior gallery"))}</p>
            <h2 className="display">
              {lang === "id" ? (
                <>
                  Lihat dulu <em>dalamnya</em>, baru jatuh hati.
                </>
              ) : (
                <>
                  See the <em>inside</em> first, then fall for it.
                </>
              )}
            </h2>
          </div>
          <p>
            {t(
              tx(
                `${semua.length} foto ruang dari ${units.length} tipe rumah. Pilih jenis ruang, lalu ketuk foto untuk melihat ukuran penuh dan membuka unitnya.`,
                `${semua.length} room photos across ${units.length} home types. Pick a room, then tap a photo to see it full size and open its listing.`,
              ),
            )}
          </p>
        </header>

        <div className="tabs" role="tablist" aria-label={t(tx("Jenis ruang", "Room type"))}>
          <button type="button" role="tab" aria-selected={tab === ""} onClick={() => (setTab(""), setMore(false))}>
            {t(tx("Semua", "All"))}
            <span>{semua.length}</span>
          </button>
          {TAB.map((kind) => {
            const jumlah = semua.filter((item) => item.room.kind === kind).length;
            if (!jumlah) return null;
            return (
              <button type="button" role="tab" key={kind} aria-selected={tab === kind} onClick={() => (setTab(kind), setMore(false))}>
                {t(roomNames[kind]).replace(" utama", "").replace("Main b", "B")}
                <span>{jumlah}</span>
              </button>
            );
          })}
        </div>

        <div className="mosaic">
          {shown.map(({ unit, room }, i) => (
            <button type="button" className="mosaic-item" key={room.foto} onClick={() => setOpen(i)} aria-label={`${t(room.name)}, ${unit.name} ${estateOf(unit).name}`}>
              <Photo k={room.foto} alt="" sizes="(max-width: 700px) 46vw, (max-width: 1100px) 31vw, 23vw" />
              <span className="mosaic-cap">
                <b>{t(room.name)}</b>
                <i>
                  {unit.name} · {estateOf(unit).name}
                </i>
              </span>
              <span className="mosaic-zoom" aria-hidden="true">
                <Icon name="expand" size={16} />
              </span>
            </button>
          ))}
        </div>

        {items.length > AWAL && (
          <div className="mosaic-more">
            <button type="button" className="btn btn-line" onClick={() => setMore(!more)}>
              {more ? t(tx("Tampilkan lebih sedikit", "Show fewer")) : t(tx(`Tampilkan ${items.length - AWAL} foto lagi`, `Show ${items.length - AWAL} more photos`))}
              <Icon name={more ? "minus" : "plus"} size={18} />
            </button>
          </div>
        )}
      </div>
      {open >= 0 && <Lightbox slides={slides} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} />}
    </section>
  );
}
