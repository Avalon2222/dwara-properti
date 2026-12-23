"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { MAKS_BANDING, useStore } from "@/components/Store";
import { unitBySlug } from "@/content/units";
import { tx } from "@/lib/types";

/** Baki kecil di bawah layar selama ada unit yang dipilih untuk dibandingkan. */
export function CompareTray() {
  const { t } = useLang();
  const { compare, toggleCompare, clearCompare } = useStore();
  const path = usePathname();
  if (compare.length === 0 || path === "/bandingkan") return null;
  return (
    <aside className="tray" aria-label={t(tx("Unit yang dibandingkan", "Homes being compared"))}>
      <ul>
        {compare.map((slug) => {
          const unit = unitBySlug(slug);
          if (!unit) return null;
          return (
            <li key={slug}>
              <img src={`/foto/${unit.ext}-720.webp`} alt="" width={44} height={44} loading="lazy" />
              <span>{unit.name}</span>
              <button type="button" aria-label={t(tx(`Keluarkan ${unit.name}`, `Remove ${unit.name}`))} onClick={() => toggleCompare(slug)}>
                <Icon name="close" size={14} />
              </button>
            </li>
          );
        })}
      </ul>
      <span className="tray-count">
        {compare.length}/{MAKS_BANDING}
      </span>
      <button type="button" className="tray-clear" onClick={clearCompare}>
        {t(tx("Kosongkan", "Clear"))}
      </button>
      <Link href="/bandingkan" className="btn btn-clay btn-sm">
        {t(tx("Bandingkan", "Compare"))}
        <Icon name="arrow" size={16} />
      </Link>
    </aside>
  );
}
