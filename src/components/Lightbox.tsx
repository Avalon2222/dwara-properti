"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Photo } from "@/components/Photo";
import { tx } from "@/lib/types";

export type Slide = { foto: string; title: string; sub?: string; note?: string; href?: string; cta?: string };

type Props = { slides: Slide[]; index: number; onIndex: (index: number) => void; onClose: () => void };

/** Penampil foto satu layar, dengan navigasi panah dan tombol Esc. */
export function Lightbox({ slides, index, onIndex, onClose }: Props) {
  const { t } = useLang();
  const close = useRef<HTMLButtonElement>(null);
  const slide = slides[index];

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      before?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onIndex((index + 1) % slides.length);
      if (event.key === "ArrowLeft") onIndex((index - 1 + slides.length) % slides.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, slides.length, onClose, onIndex]);

  if (!slide) return null;
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={slide.title} onClick={(event) => event.target === event.currentTarget && onClose()}>
      <button ref={close} type="button" className="lightbox-close" aria-label={t(tx("Tutup", "Close"))} onClick={onClose}>
        <Icon name="close" />
      </button>
      <figure>
        <div className="lightbox-photo">
          <Photo key={slide.foto} k={slide.foto} alt={slide.title} sizes="100vw" eager />
        </div>
        <figcaption>
          <div>
            {slide.sub && <p className="lightbox-sub">{slide.sub}</p>}
            <p className="display lightbox-title">{slide.title}</p>
            {slide.note && <p className="lightbox-note">{slide.note}</p>}
          </div>
          <div className="lightbox-tools">
            {slide.href && (
              <Link href={slide.href} className="btn btn-light btn-sm" onClick={onClose}>
                {slide.cta ?? t(tx("Lihat unit", "See the home"))}
                <Icon name="arrow" size={16} />
              </Link>
            )}
            <span className="lightbox-count">
              {index + 1} / {slides.length}
            </span>
          </div>
        </figcaption>
      </figure>
      {slides.length > 1 && (
        <>
          <button type="button" className="lightbox-nav lightbox-prev" aria-label={t(tx("Foto sebelumnya", "Previous photo"))} onClick={() => onIndex((index - 1 + slides.length) % slides.length)}>
            <Icon name="chevron" />
          </button>
          <button type="button" className="lightbox-nav lightbox-next" aria-label={t(tx("Foto berikutnya", "Next photo"))} onClick={() => onIndex((index + 1) % slides.length)}>
            <Icon name="chevron" />
          </button>
        </>
      )}
    </div>
  );
}
