"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { estateBySlug } from "@/content/estates";
import { unitBySlug } from "@/content/units";
import { Film } from "@/film/Film";
import { lembayungScene, sagaraScene } from "@/film/scenes";
import type { FilmScene } from "@/film/scenes";
import { hargaRingkas, rupiahRingkas } from "@/lib/format";
import { bukaKpr } from "@/lib/jembatan";
import { cicilanAwal, jumlahKamar, labelStatus } from "@/lib/ringkas";
import { tx } from "@/lib/types";
import type { Text } from "@/lib/types";

function Lead({ scene, title, body }: { scene: FilmScene; title: ReactNode; body: Text }) {
  const { lang, t } = useLang();
  const unit = unitBySlug(scene.unit)!;
  const estate = estateBySlug(scene.estate)!;
  return (
    <div className="hero-lead tour-lead">
      <p className="eyebrow">
        {t(tx("Tur rumah", "Home tour"))} · {estate.name}, {t(estate.area)}
      </p>
      <h2 className="display hero-title">{title}</h2>
      <p className="hero-sub">{t(body)}</p>
      <dl className="tour-facts">
        <div>
          <dt>{t(tx("Tipe", "Type"))}</dt>
          <dd>{unit.name}</dd>
        </div>
        <div>
          <dt>{t(tx("Luas", "Size"))}</dt>
          <dd>
            {unit.lt} / {unit.lb} m²
          </dd>
        </div>
        <div>
          <dt>{t(tx("Kamar", "Rooms"))}</dt>
          <dd>{jumlahKamar(unit, lang)}</dd>
        </div>
        <div>
          <dt>{t(tx("Harga", "Price"))}</dt>
          <dd>{hargaRingkas(unit.harga, lang)}</dd>
        </div>
      </dl>
      <p className="hero-scroll">
        <i aria-hidden="true" />
        {t(scene.doorHint)}
      </p>
    </div>
  );
}

function Tail({ scene, title }: { scene: FilmScene; title: ReactNode }) {
  const { lang, t } = useLang();
  const unit = unitBySlug(scene.unit)!;
  const estate = estateBySlug(scene.estate)!;
  return (
    <div className="hero-lead tour-lead">
      <p className="eyebrow">
        {estate.name} · {labelStatus(unit, lang)}
      </p>
      <h2 className="display hero-title">{title}</h2>
      <p className="hero-sub">
        {t(unit.ringkas)} {t(tx("Cicilan mulai", "Instalments from"))} {rupiahRingkas(cicilanAwal(unit), lang)} {t(tx("per bulan dengan uang muka 20%.", "a month with a 20% down payment."))}
      </p>
      <div className="hero-cta">
        <Link href={`/unit/${unit.slug}`} className="btn btn-primary">
          {t(tx("Lihat detail unit", "See the full listing"))}
          <Icon name="arrow" size={18} />
        </Link>
        <button type="button" className="btn btn-line" onClick={() => bukaKpr({ unit: unit.slug })}>
          {t(tx("Hitung KPR-nya", "Run the mortgage"))}
        </button>
      </div>
    </div>
  );
}

export function TourSagara() {
  const { lang } = useLang();
  const unit = unitBySlug(sagaraScene.unit)!;
  return (
    <Film
      scene={sagaraScene}
      layout="kiri"
      id="tur-sagara"
      lead={
        <Lead
          scene={sagaraScene}
          title={
            lang === "id" ? (
              <>
                Masuk lewat <em>pintu kaca</em>, langsung dari tepi kolam.
              </>
            ) : (
              <>
                Step in through the <em>glass door</em>, straight from the pool.
              </>
            )
          }
          body={tx(
            "Sagara 9 adalah vila dua lantai dengan kolam pribadi. Gulir pelan-pelan: pintunya bergeser, lalu kita berjalan dari ruang keluarga sampai kamar utama di lantai atas.",
            "Sagara 9 is a two-storey villa with a private pool. Scroll slowly: the door slides open, then we walk from the living room up to the main bedroom.",
          )}
        />
      }
      tail={
        <Tail
          scene={sagaraScene}
          title={
            lang === "id" ? (
              <>
                {unit.name}, mulai <em>{hargaRingkas(unit.harga, lang)}</em>.
              </>
            ) : (
              <>
                {unit.name}, from <em>{hargaRingkas(unit.harga, lang)}</em>.
              </>
            )
          }
        />
      }
    />
  );
}

export function TourLembayung() {
  const { lang } = useLang();
  const unit = unitBySlug(lembayungScene.unit)!;
  return (
    <Film
      scene={lembayungScene}
      layout="kanan"
      id="tur-lembayung"
      lead={
        <Lead
          scene={lembayungScene}
          title={
            lang === "id" ? (
              <>
                Senja di Dago Atas. <em>Lampunya sudah menyala.</em>
              </>
            ) : (
              <>
                Dusk in upper Dago. <em>The lights are already on.</em>
              </>
            )
          }
          body={tx(
            "Tipe Senja dibangun mengelilingi pohon lama di kavlingnya. Gulir untuk berjalan mendekat, masuk lewat teras, lalu naik ke kamar yang menghadap lembah.",
            "Tipe Senja is built around the old tree on its lot. Scroll to walk up, enter through the terrace, then climb to the bedroom that faces the valley.",
          )}
        />
      }
      tail={
        <Tail
          scene={lembayungScene}
          title={
            lang === "id" ? (
              <>
                {unit.name}, mulai <em>{hargaRingkas(unit.harga, lang)}</em>.
              </>
            ) : (
              <>
                {unit.name}, from <em>{hargaRingkas(unit.harga, lang)}</em>.
              </>
            )
          }
        />
      }
    />
  );
}
