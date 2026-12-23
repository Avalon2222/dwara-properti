"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { unitBySlug, unitsOf } from "@/content/units";
import { hargaRingkas, jutaKeRupiah, rupiahRingkas } from "@/lib/format";
import { bukaSurvei } from "@/lib/jembatan";
import { simulasi } from "@/lib/kpr";
import { lotTermurah, sitePlan, stokEstate } from "@/lib/siteplan";
import type { FeatureKind, Lot, LotStatus } from "@/lib/siteplan";
import { kprDefault } from "@/content/site";
import { tx } from "@/lib/types";
import type { Text } from "@/lib/types";

const STATUS: Record<LotStatus, Text> = { tersedia: tx("Tersedia", "Available"), dipesan: tx("Dipesan", "Reserved"), terjual: tx("Terjual", "Sold") };
const FITUR: Record<FeatureKind, Text> = { taman: tx("Taman utama", "Main park"), danau: tx("Danau", "Lake"), clubhouse: tx("Clubhouse", "Clubhouse") };
const TEPI: Record<FeatureKind, Text> = { taman: tx("Di sebelah taman", "Next to the park"), danau: tx("Di tepi danau", "On the lakefront"), clubhouse: tx("Di sebelah clubhouse", "Next to the clubhouse") };

function Fitur({ kind, x, y, w, h, label }: { kind: FeatureKind; x: number; y: number; w: number; h: number; label: string }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g className={`sp-fitur sp-${kind}`}>
      {kind === "danau" ? (
        <>
          <rect x={x} y={y} width={w} height={h} rx="18" className="sp-lawn" />
          <ellipse cx={cx} cy={cy} rx={w * 0.42} ry={h * 0.4} className="sp-water" />
          <ellipse cx={cx - 8} cy={cy - 10} rx={w * 0.24} ry={h * 0.2} className="sp-water-2" />
        </>
      ) : (
        <>
          <rect x={x} y={y} width={w} height={h} rx="18" className="sp-lawn" />
          {kind === "clubhouse" && <rect x={cx - w * 0.28} y={cy - 34} width={w * 0.56} height={68} rx="6" className="sp-building" />}
          {[
            [0.2, 0.16],
            [0.78, 0.2],
            [0.16, 0.8],
            [0.82, 0.82],
            [0.5, 0.1],
            [0.5, 0.92],
          ].map(([fx, fy]) => (
            <circle key={`${fx}-${fy}`} cx={x + w * fx} cy={y + h * fy} r="11" className="sp-tree" />
          ))}
        </>
      )}
      <text x={cx} y={kind === "clubhouse" ? cy + 5 : cy + 4} textAnchor="middle" className="sp-fitur-label">
        {label}
      </text>
    </g>
  );
}

export function SitePlan({ estate }: { estate: string }) {
  const { lang, t } = useLang();
  const plan = useMemo(() => sitePlan(estate), [estate]);
  const tipe = unitsOf(estate);
  const [pilih, setPilih] = useState<string>("");
  const [saring, setSaring] = useState<string>("");
  if (!plan) return null;

  const stok = stokEstate(estate);
  const lot = plan.lots.find((item) => item.id === pilih);
  const unit = lot ? unitBySlug(lot.unit) : undefined;
  const label = (item: Lot) => `${t(tx("Kavling", "Lot"))} ${item.id}, ${unitBySlug(item.unit)?.name}, ${t(STATUS[item.status])}, ${hargaRingkas(item.harga, lang)}`;

  return (
    <div className="siteplan">
      <div className="sp-main">
        <div className="tabs" role="group" aria-label={t(tx("Saring tipe", "Filter by type"))}>
          <button type="button" aria-selected={saring === ""} onClick={() => setSaring("")}>
            {t(tx("Semua tipe", "All types"))}
          </button>
          {tipe.map((item) => (
            <button type="button" key={item.slug} aria-selected={saring === item.slug} onClick={() => setSaring(saring === item.slug ? "" : item.slug)}>
              {item.name}
              <span>{plan.lots.filter((entry) => entry.unit === item.slug && entry.status === "tersedia").length}</span>
            </button>
          ))}
        </div>
        <div className="sp-canvas">
          <svg viewBox={`0 0 ${plan.lebar} ${plan.tinggi}`} role="group" aria-label={t(tx("Site plan cluster yang sedang dipasarkan", "Site plan of the cluster on sale"))}>
            <rect x="0" y="0" width={plan.lebar} height={plan.tinggi} rx="22" className="sp-ground" />
            {plan.jalan.map((jalan, index) => (
              <rect key={index} x={jalan.x} y={jalan.y} width={jalan.w} height={jalan.h} rx="10" className="sp-road" />
            ))}
            <line x1="34" y1="301" x2={plan.fitur.x - 26} y2="301" className="sp-road-mark" />
            <Fitur kind={plan.fitur.kind} x={plan.fitur.x} y={plan.fitur.y} w={plan.fitur.w} h={plan.fitur.h} label={t(FITUR[plan.fitur.kind])} />
            <g className="sp-gate">
              <rect x="6" y="277" width="30" height="48" rx="8" />
              <text x="8" y="345">
                {t(tx("Gerbang", "Gate"))}
              </text>
            </g>
            {plan.blok.map((blok) => (
              <text key={blok.id} x={blok.x} y={blok.y + 7} textAnchor="middle" className="sp-blok">
                {blok.id}
              </text>
            ))}
            {plan.lots.map((item) => {
              const redup = saring !== "" && item.unit !== saring;
              return (
                <g
                  key={item.id}
                  className="sp-lot"
                  data-status={item.status}
                  data-on={item.id === pilih ? "" : undefined}
                  data-dim={redup ? "" : undefined}
                  role="button"
                  tabIndex={0}
                  aria-pressed={item.id === pilih}
                  aria-label={label(item)}
                  onClick={() => setPilih(item.id === pilih ? "" : item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setPilih(item.id === pilih ? "" : item.id);
                    }
                  }}
                >
                  <rect x={item.x + 2.5} y={item.y + 2.5} width={item.w - 5} height={item.h - 5} rx="7" />
                  <text x={item.x + item.w / 2} y={item.y + item.h / 2 + 5} textAnchor="middle">
                    {String(item.no).padStart(2, "0")}
                  </text>
                </g>
              );
            })}
            <g className="sp-compass" transform="translate(952 40)">
              <circle r="20" />
              <path d="M0 -13 5 4H-5Z" />
              <text y="-25" textAnchor="middle">
                U
              </text>
            </g>
          </svg>
        </div>
        <ul className="sp-legend">
          {(["tersedia", "dipesan", "terjual"] as LotStatus[]).map((status) => (
            <li key={status} data-status={status}>
              <i aria-hidden="true" />
              {t(STATUS[status])} <b>{stok[status]}</b>
            </li>
          ))}
          <li className="sp-legend-note">{t(tx("Ilustrasi cluster yang sedang dipasarkan. Stok hanya contoh.", "An illustration of the cluster on sale. Stock is sample data."))}</li>
        </ul>
      </div>

      <aside className="sp-panel" aria-live="polite">
        {lot && unit ? (
          <>
            <p className="eyebrow">
              {t(tx("Blok", "Block"))} {lot.blok}
            </p>
            <h3 className="display">
              {t(tx("Kavling", "Lot"))} {lot.id}
            </h3>
            <div className="sp-chips">
              <span className={`chip ${lot.status === "tersedia" ? "chip-ok" : lot.status === "dipesan" ? "chip-warn" : ""}`}>{t(STATUS[lot.status])}</span>
              {lot.hook && <span className="chip chip-clay">{t(tx("Hook, tanah lebih luas", "Corner lot, more land"))}</span>}
              {lot.tepi && <span className="chip chip-clay">{t(TEPI[plan.fitur.kind])}</span>}
            </div>
            <dl>
              <div>
                <dt>{t(tx("Tipe", "Type"))}</dt>
                <dd>
                  <Link href={`/unit/${unit.slug}`}>{unit.name}</Link>
                </dd>
              </div>
              <div>
                <dt>{t(tx("Luas tanah", "Land"))}</dt>
                <dd>{lot.lt} m²</dd>
              </div>
              <div>
                <dt>{t(tx("Luas bangunan", "Building"))}</dt>
                <dd>{unit.lb} m²</dd>
              </div>
              <div>
                <dt>{t(tx("Harga", "Price"))}</dt>
                <dd>{lot.status === "terjual" ? "–" : hargaRingkas(lot.harga, lang)}</dd>
              </div>
              {lot.status !== "terjual" && (
                <div>
                  <dt>{t(tx("Cicilan mulai", "Instalments from"))}</dt>
                  <dd>
                    {rupiahRingkas(simulasi({ harga: jutaKeRupiah(lot.harga), ...kprDefault }).cicilanFix, lang)}
                    {t(tx("/bln", "/mo"))}
                  </dd>
                </div>
              )}
            </dl>
            {lot.status === "tersedia" ? (
              <button type="button" className="btn btn-clay" onClick={() => bukaSurvei({ estate, unit: unit.slug })}>
                <Icon name="calendar" size={18} />
                {t(tx("Survei kavling ini", "View this lot"))}
              </button>
            ) : (
              <p className="sp-hint">
                {lot.status === "dipesan"
                  ? t(tx("Kavling ini sedang ditahan pembeli lain selama 14 hari. Bila batal, kavling dibuka kembali.", "Another buyer is holding this lot for 14 days. If they withdraw, it reopens."))
                  : t(tx("Kavling ini sudah terjual. Pilih kavling berwarna hijau untuk melihat yang masih tersedia.", "This lot is sold. Pick a green lot to see what is still available."))}
              </p>
            )}
            <Link href={`/unit/${unit.slug}`} className="link">
              {t(tx(`Lihat ${unit.name}`, `See ${unit.name}`))}
              <Icon name="arrow" size={16} />
            </Link>
          </>
        ) : (
          <>
            <p className="eyebrow">{t(tx("Site plan interaktif", "Interactive site plan"))}</p>
            <h3 className="display">{t(tx("Ketuk kavling untuk melihat harganya.", "Tap a lot to see its price."))}</h3>
            <p className="sp-hint">{t(tx("Kavling hook lebih luas 15%. Kavling di tepi taman atau danau punya harga sedikit lebih tinggi.", "Corner lots are 15% larger. Lots beside the park or lake are priced slightly higher."))}</p>
            <ul className="sp-cheapest">
              {tipe.map((item) => {
                const murah = lotTermurah(item.slug);
                if (!murah) return null;
                return (
                  <li key={item.slug}>
                    <button type="button" onClick={() => setPilih(murah.id)}>
                      <span>
                        <b>{item.name}</b>
                        <i>
                          {t(tx("termurah di", "lowest at"))} {murah.id}
                        </i>
                      </span>
                      <em>{hargaRingkas(murah.harga, lang)}</em>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}
