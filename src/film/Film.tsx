"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useLang } from "@/components/LangProvider";
import { estateBySlug } from "@/content/estates";
import { unitBySlug } from "@/content/units";
import { ukuranRuang } from "@/lib/denah";
import { hargaRingkas, ukuran } from "@/lib/format";
import { keAtas } from "@/lib/jembatan";
import aset from "./aset.json";
import { Stage } from "./gl";
import type { Img } from "./gl";
import { clamp01 } from "./layout";
import type { Grid, Rect } from "./layout";
import type { FilmScene } from "./scenes";
import { shot } from "./shot";
import { build, CAP } from "./timeline";

type Varian = { a: number; f: number[]; d?: number[]; k?: number[] };
const manifes = aset as unknown as Record<string, { w: Varian; t: Varian }>;

const KIND = { swing: 0, slide: 1, glow: 2 } as const;
const WARNA: Record<FilmScene["tone"], [number, number, number]> = { paper: [0.969, 0.957, 0.933], ink: [0.086, 0.106, 0.094] };

async function muat(url: string): Promise<TexImageSource> {
  if (typeof createImageBitmap === "function") {
    try {
      const jawaban = await fetch(url);
      if (!jawaban.ok) throw new Error(String(jawaban.status));
      return await createImageBitmap(await jawaban.blob());
    } catch {
      // Lanjut ke cara lama di bawah.
    }
  }
  const gambar = new Image();
  gambar.decoding = "async";
  gambar.src = url;
  await gambar.decode();
  return gambar;
}

type Props = {
  scene: FilmScene;
  layout: "hero" | "kiri" | "kanan";
  /** Teks saat adegan belum dimulai dan setelah selesai. */
  lead: ReactNode;
  tail: ReactNode;
  id?: string;
};

export function Film({ scene, layout, lead, tail, id }: Props) {
  const { lang, t } = useLang();
  const timeline = useMemo(() => build(scene), [scene]);
  const [state, setState] = useState<"wait" | "on" | "off">("wait");
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLDivElement>(null);
  const tailRef = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);

  const unit = unitBySlug(scene.unit);
  const estate = estateBySlug(scene.estate);

  useEffect(() => {
    const nodes = [section.current, pin.current, canvas.current, slot.current, leadRef.current, tailRef.current, hud.current, bar.current];
    if (nodes.some((node) => !node)) return;
    const el = {
      section: section.current!,
      pin: pin.current!,
      canvas: canvas.current!,
      slot: slot.current!,
      lead: leadRef.current!,
      tail: tailRef.current!,
      hud: hud.current!,
      bar: bar.current!,
    };
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState("off");
      return;
    }
    let stage: Stage;
    try {
      stage = new Stage(el.canvas);
    } catch {
      setState("off");
      return;
    }

    const view = { w: 1, h: 1 };
    let rest: Rect = { x: 0, y: 0, w: 1, h: 1 };
    let grid: Grid = { cols: scene.cols, rows: scene.rows, gapX: 0, gapY: 0 };
    let radius = 14;
    let wide = true;
    let tileWide = true;
    let measured = false;
    let generation = 0;
    let bigRun = 0;
    let alive = true;
    let near = false;
    let dirty = true;
    let shown = false;
    let raf = 0;
    let then = 0;
    let cur = -1;
    let pan: [number, number] = [0, 0];
    let aim: [number, number] = [0, 0];
    let cap = -2;
    let full = false;

    const photos: { small: Img | null; big: Img | null }[] = timeline.photos.map(() => ({ small: null, big: null }));
    const tiles: (Img | null)[] = scene.tiles.map(() => null);
    const caps = Array.from(el.hud.querySelectorAll<HTMLElement>("[data-cap]"));
    const steps = Array.from(el.hud.querySelectorAll<HTMLElement>("[data-step]"));

    const make = async (key: string, variant: "w" | "t", big: boolean): Promise<Img> => {
      const info = manifes[key][variant];
      const source = await muat(`/foto/${key}-${variant}${big ? "" : "s"}.webp`);
      const tex = stage.texture(source);
      if ("close" in source) source.close();
      return { tex, a: info.a, fx: info.f[0], fy: info.f[1], d: info.d ? [info.d[0], info.d[1], info.d[2], info.d[3]] : undefined, big };
    };

    const ready = () => {
      if (shown) return;
      if (!photos[0].small && !photos[0].big) return;
      if (tiles.some((tile, index) => index !== scene.tile && !tile)) return;
      shown = true;
      setState("on");
    };

    const loadSmall = () => {
      const gen = generation;
      timeline.photos.forEach((key, index) => {
        make(key, wide ? "w" : "t", false)
          .then((img) => {
            if (!alive || gen !== generation) return stage.release(img.tex);
            photos[index].small = img;
            dirty = true;
            ready();
          })
          .catch(() => {});
      });
      scene.tiles.forEach((key, index) => {
        if (index === scene.tile) return;
        make(key, tileWide ? "w" : "t", false)
          .then((img) => {
            if (!alive || gen !== generation) return stage.release(img.tex);
            tiles[index] = img;
            dirty = true;
            ready();
          })
          .catch(() => {});
      });
    };

    // Foto besar dimuat satu per satu, hanya saat adegan dekat dengan layar.
    const loadBig = async () => {
      const run = ++bigRun;
      const gen = generation;
      for (let index = 0; index < timeline.photos.length; index++) {
        if (photos[index].big) continue;
        try {
          const img = await make(timeline.photos[index], wide ? "w" : "t", true);
          if (!alive || run !== bigRun || gen !== generation) return stage.release(img.tex);
          photos[index].big = img;
          dirty = true;
        } catch {
          // Foto kecil tetap dipakai.
        }
      }
    };

    const dropBig = () => {
      bigRun++;
      for (const item of photos) {
        if (item.big) stage.release(item.big.tex);
        item.big = null;
      }
    };

    const dropAll = () => {
      dropBig();
      for (const item of photos) {
        if (item.small) stage.release(item.small.tex);
        item.small = null;
      }
      tiles.forEach((tile, index) => {
        if (tile) stage.release(tile.tex);
        tiles[index] = null;
      });
    };

    const measure = () => {
      const p = el.pin.getBoundingClientRect();
      const s = el.slot.getBoundingClientRect();
      if (p.width < 2 || p.height < 2 || s.width < 2 || s.height < 2) return;
      const style = getComputedStyle(el.slot);
      const gap = parseFloat(style.columnGap) || 0;
      radius = parseFloat(style.getPropertyValue("--tile-radius")) || 14;
      view.w = p.width;
      view.h = p.height;
      rest = { x: s.left - p.left, y: s.top - p.top, w: s.width, h: s.height };
      grid = { cols: scene.cols, rows: scene.rows, gapX: scene.cols > 1 ? gap / s.width : 0, gapY: scene.rows > 1 ? gap / s.height : 0 };
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6_500_000 / (view.w * view.h))));
      stage.resize(view.w, view.h, dpr);
      const nextWide = view.w >= view.h;
      const nextTileWide = (s.width - gap * (scene.cols - 1)) / scene.cols >= (s.height - gap * (scene.rows - 1)) / scene.rows;
      if (!measured || nextWide !== wide || nextTileWide !== tileWide) {
        measured = true;
        wide = nextWide;
        tileWide = nextTileWide;
        generation++;
        dropAll();
        loadSmall();
        if (near) void loadBig();
      }
      dirty = true;
    };

    const pick = (index: number) => photos[index]?.big ?? photos[index]?.small ?? null;

    const render = () => {
      const s = shot(timeline, scene, cur, view, rest, grid);
      const anchor = manifes[timeline.photos[0]][wide ? "w" : "t"].k ?? scene.approach?.anchor ?? [0.5, 0.5];
      stage.draw({
        mode: s.mode,
        t: s.t,
        bg: WARNA[scene.tone],
        pan,
        rect: s.rect,
        cols: scene.cols,
        rows: scene.rows,
        gap: [grid.gapX, grid.gapY],
        radius: radius * s.round,
        active: scene.tile,
        dim: 0,
        over: s.over,
        tiles: tiles.map((tile, index) => (index === scene.tile ? pick(0) : tile)),
        A: pick(s.a),
        B: pick(s.b),
        az: s.az,
        bz: s.bz,
        kind: KIND[scene.door.kind],
        hinge: scene.door.hinge,
        anchor: [anchor[0], anchor[1]],
      });

      el.lead.style.opacity = s.lead.toFixed(3);
      el.lead.style.visibility = s.lead < 0.02 ? "hidden" : "visible";
      el.tail.style.opacity = s.tail.toFixed(3);
      el.tail.style.visibility = s.tail < 0.02 ? "hidden" : "visible";
      el.slot.style.opacity = s.labels.toFixed(3);
      el.slot.style.visibility = s.labels < 0.02 ? "hidden" : "visible";
      el.hud.style.opacity = s.full.toFixed(3);
      el.bar.style.transform = `scaleX(${cur.toFixed(4)})`;

      if (s.cap !== cap) {
        cap = s.cap;
        for (const item of caps) item.toggleAttribute("data-on", Number(item.dataset.cap) === cap);
        for (const item of steps) item.toggleAttribute("data-on", Number(item.dataset.step) === cap);
      }
      const nowFull = s.full > 0.5;
      if (nowFull !== full) {
        full = nowFull;
        el.pin.toggleAttribute("data-full", full);
        if (full) root.dataset.film = scene.id;
        else if (root.dataset.film === scene.id) delete root.dataset.film;
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive || stage.lost) return;
      const dt = Math.min(0.1, then ? (now - then) / 1000 : 0.016);
      then = now;
      const box = el.section.getBoundingClientRect();
      const travel = box.height - view.h;
      const target = travel > 0 ? clamp01(-box.top / travel) : 0;
      if (!near) {
        // Sudah jauh dari layar: langsung ke posisi akhir supaya tanda layar penuh tidak tertinggal.
        if (cur >= 0 && cur !== target) {
          cur = target;
          render();
        }
        return;
      }
      const k = 1 - Math.exp(-dt / 0.11);
      let moving = false;
      if (cur < 0) {
        cur = target;
        dirty = true;
      } else if (Math.abs(target - cur) > 0.00012) {
        cur += (target - cur) * k;
        moving = true;
      } else if (cur !== target) {
        cur = target;
        dirty = true;
      }
      if (Math.abs(aim[0] - pan[0]) + Math.abs(aim[1] - pan[1]) > 0.0004) {
        pan = [pan[0] + (aim[0] - pan[0]) * k * 0.5, pan[1] + (aim[1] - pan[1]) * k * 0.5];
        moving = true;
      }
      if (moving || dirty) {
        dirty = false;
        render();
      }
      if (near) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (!raf && near && alive) {
        then = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const next = entries.some((entry) => entry.isIntersecting);
        if (next === near) return;
        near = next;
        if (near) {
          void loadBig();
          wake();
        } else {
          dropBig();
          if (root.dataset.film === scene.id) delete root.dataset.film;
          full = false;
          el.pin.removeAttribute("data-full");
        }
      },
      { rootMargin: "120% 0px 120% 0px" },
    );
    observer.observe(el.section);

    const resizer = new ResizeObserver(() => {
      measure();
      wake();
    });
    resizer.observe(el.pin);
    resizer.observe(el.slot);
    measure();

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      aim = [(event.clientX / window.innerWidth - 0.5) * 0.036, (event.clientY / window.innerHeight - 0.5) * 0.036];
    };
    el.pin.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizer.disconnect();
      el.pin.removeEventListener("pointermove", onPointer);
      dropAll();
      if (root.dataset.film === scene.id) delete root.dataset.film;
    };
  }, [scene, timeline]);

  const skip = () => {
    const box = section.current?.getBoundingClientRect();
    if (box) window.scrollTo({ top: window.scrollY + box.bottom - 64, behavior: "smooth" });
  };

  const vars = { "--film-len": timeline.length, "--cols": scene.cols, "--rows": scene.rows } as CSSProperties;
  const specs = unit
    ? [`LT ${unit.lt} m²`, `LB ${unit.lb} m²`, `${unit.kt}${unit.ktPlus ? `+${unit.ktPlus}` : ""} ${lang === "id" ? "KT" : "BR"}`, `${unit.lantai} ${lang === "id" ? "lantai" : unit.lantai > 1 ? "floors" : "floor"}`]
    : [];

  return (
    <section ref={section} id={id} className="film" data-layout={layout} data-tone={scene.tone} data-state={state} style={vars}>
      <div ref={pin} className="film-pin">
        <canvas ref={canvas} className="film-canvas" aria-hidden="true" />
        <div className="film-rest">
          <div className="film-text">
            <div ref={leadRef} className="film-lead">
              {lead}
            </div>
            <div ref={tailRef} className="film-tail">
              {tail}
            </div>
          </div>
          <div ref={slot} className="film-slot">
            {scene.tiles.map((key, index) => {
              const place = estateBySlug(scene.tileEstates[index]);
              const focus = manifes[key].w.f;
              return (
                <Link key={key} href={`/perumahan/${scene.tileEstates[index]}`} className="film-tile">
                  <img src={`/foto/${key}-ws.webp`} alt={place ? `${place.name}, ${t(place.area)}` : ""} style={{ objectPosition: `${focus[0] * 100}% ${focus[1] * 100}%` }} decoding="async" />
                  {place && scene.tiles.length > 1 && (
                    <span className="film-tile-label">
                      <b>{place.name}</b>
                      <i>{t(place.area)}</i>
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        <div ref={hud} className="film-hud" aria-hidden="true">
          <div className="film-top">
            <button type="button" className="film-brand" onClick={keAtas} tabIndex={-1}>
              Dwara
            </button>
            <button type="button" className="film-skip" onClick={skip} tabIndex={-1}>
              {lang === "id" ? "Lewati tur" : "Skip the tour"}
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M8 2v11M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="film-bottom">
            <div className="film-caps">
              {unit && estate && (
                <div className="film-cap" data-cap={CAP.ext}>
                  <p className="film-eyebrow">
                    {estate.name} · {t(estate.area)}
                  </p>
                  <p className="film-title">{unit.name}</p>
                  <p className="film-specs">
                    {specs.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </p>
                  <p className="film-price">
                    {lang === "id" ? "Mulai" : "From"} <b>{hargaRingkas(unit.harga, lang)}</b>
                  </p>
                  <p className="film-hint">{t(scene.doorHint)}</p>
                </div>
              )}
              {scene.rooms.map((room, index) => {
                const size = unit ? ukuranRuang(unit, room.size) : null;
                return (
                  <div className="film-cap" data-cap={CAP.room + index} key={room.key}>
                    <p className="film-eyebrow">
                      Interior {index + 1}/{scene.rooms.length}
                      {unit ? ` · ${unit.name}` : ""}
                    </p>
                    <p className="film-title">{t(room.title)}</p>
                    <p className="film-note">{t(room.note)}</p>
                    {size && <p className="film-size">± {ukuran(size[0], size[1], lang)}</p>}
                  </div>
                );
              })}
            </div>
            <ol className="film-steps">
              <li data-step={CAP.ext}>{lang === "id" ? "Tampak luar" : "Exterior"}</li>
              {scene.rooms.map((room, index) => (
                <li data-step={CAP.room + index} key={room.key}>
                  {t(room.title).split(",")[0]}
                </li>
              ))}
            </ol>
          </div>
          <div className="film-bar">
            <i ref={bar} />
          </div>
        </div>
      </div>
    </section>
  );
}
