"use client";

import { useMemo, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { Photo } from "@/components/Photo";
import { denah } from "@/lib/denah";
import type { PlanRoom } from "@/lib/denah";
import { angka, ukuran } from "@/lib/format";
import { tx } from "@/lib/types";
import type { RoomKind, Unit } from "@/lib/types";

const S = 40;
const PAD = 26;
const DALAM = ["hidup", "tidur", "basah"];

/** Ruang di denah yang punya foto di galeri unit. */
const FOTO: Record<string, RoomKind> = { keluarga: "keluarga", dapur: "dapur", makan: "makan", utama: "tidur", "km-utama": "mandi", km: "mandi", teras: "teras", dek: "teras", balkon: "teras" };

const luas = (room: PlanRoom) => room.w * room.h;
const sisi = (room: PlanRoom): [number, number] => {
  const dua = [Math.round(room.w * 10) / 10, Math.round(room.h * 10) / 10].sort((a, b) => a - b);
  return [dua[0], dua[1]];
};

export function FloorPlan({ unit }: { unit: Unit }) {
  const { lang, t } = useLang();
  const lantai = useMemo(() => denah(unit), [unit]);
  const [index, setIndex] = useState(0);
  const [aktif, setAktif] = useState("keluarga");
  const floor = lantai[Math.min(index, lantai.length - 1)];
  const room = floor.rooms.find((item) => item.key === aktif) ?? floor.rooms.find((item) => DALAM.includes(item.jenis)) ?? floor.rooms[0];
  const foto = unit.rooms.find((item) => item.kind === FOTO[room.key]);
  const W = floor.w * S + PAD * 2;
  const H = floor.h * S + PAD * 2;

  return (
    <div className="plan">
      <div className="plan-main">
        {lantai.length > 1 && (
          <div className="tabs" role="tablist" aria-label={t(tx("Lantai", "Floor"))}>
            {lantai.map((item, i) => (
              <button
                type="button"
                role="tab"
                key={item.name.id}
                aria-selected={i === index}
                onClick={() => {
                  setIndex(i);
                  setAktif(item.rooms.find((entry) => DALAM.includes(entry.jenis))?.key ?? item.rooms[0].key);
                }}
              >
                {t(item.name)}
              </button>
            ))}
          </div>
        )}
        <div className="plan-canvas">
          <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${t(tx("Denah", "Floor plan"))} ${unit.name}, ${t(floor.name)}`} style={{ maxHeight: 560, aspectRatio: `${W} / ${H}` }}>
            {floor.rooms.map((item) => {
              const x = PAD + item.x * S;
              const y = PAD + item.y * S;
              const w = item.w * S;
              const h = item.h * S;
              const [a, b] = sisi(item);
              const kecil = w < 96 || h < 62;
              return (
                <g
                  key={item.key}
                  className="plan-room"
                  data-jenis={item.jenis}
                  data-on={item.key === room.key ? "" : undefined}
                  role="button"
                  tabIndex={0}
                  aria-pressed={item.key === room.key}
                  aria-label={`${t(item.name)}, ${ukuran(a, b, lang)}`}
                  onClick={() => setAktif(item.key)}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setAktif(item.key)}
                  onFocus={() => setAktif(item.key)}
                >
                  <rect x={x} y={y} width={w} height={h} />
                  <text x={x + w / 2} y={y + h / 2 + (kecil ? 4 : -3)} textAnchor="middle" className="plan-name" style={{ fontSize: w < 110 ? 10.5 : 13 }}>
                    {w < 70 ? t(item.name).split(" ")[0] : t(item.name)}
                  </text>
                  {!kecil && (
                    <text x={x + w / 2} y={y + h / 2 + 15} textAnchor="middle" className="plan-size">
                      {ukuran(a, b, lang)}
                    </text>
                  )}
                </g>
              );
            })}
            {index === 0 && (
              <g className="plan-entry">
                <path d={`M${W / 2} ${H - 4} v-14 m-5 5 5-5 5 5`} />
              </g>
            )}
          </svg>
        </div>
        <p className="plan-note">
          {t(
            tx(
              "Denah ilustrasi dengan ukuran yang dibulatkan. Gambar kerja resmi diberikan saat survei.",
              "An illustrative plan with rounded sizes. Official working drawings are provided at the viewing.",
            ),
          )}
        </p>
      </div>
      <aside className="plan-panel" aria-live="polite">
        <p className="eyebrow">{t(floor.name)}</p>
        <h3 className="display">{t(room.name)}</h3>
        <dl>
          <div>
            <dt>{t(tx("Ukuran", "Size"))}</dt>
            <dd>{ukuran(...sisi(room), lang)}</dd>
          </div>
          <div>
            <dt>{t(tx("Luas", "Area"))}</dt>
            <dd>{angka(luas(room), lang, 1)} m²</dd>
          </div>
        </dl>
        {foto && (
          <figure className="plan-photo">
            <Photo k={foto.foto} alt={`${t(foto.name)}, ${unit.name}`} sizes="(max-width: 900px) 92vw, 30vw" />
            <figcaption>{t(foto.note)}</figcaption>
          </figure>
        )}
        <ul className="plan-list">
          {floor.rooms.map((item) => (
            <li key={item.key}>
              <button type="button" aria-pressed={item.key === room.key} onClick={() => setAktif(item.key)}>
                <i data-jenis={item.jenis} aria-hidden="true" />
                <span>{t(item.name)}</span>
                <em>{ukuran(...sisi(item), lang)}</em>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
