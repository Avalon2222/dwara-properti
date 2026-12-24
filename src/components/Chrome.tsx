"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { Icon, Mark } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { useStore } from "@/components/Store";
import { estates } from "@/content/estates";
import { site } from "@/content/site";
import { keAtas } from "@/lib/jembatan";
import { tx } from "@/lib/types";

const nav = [
  { href: "/#perumahan", label: tx("Perumahan", "Estates") },
  { href: "/#unit", label: tx("Cari unit", "Find a home") },
  { href: "/#interior", label: tx("Interior", "Interiors") },
  { href: "/#kpr", label: tx("Simulasi KPR", "Mortgage") },
  { href: "/#proses", label: tx("Cara beli", "How to buy") },
  { href: "/#faq", label: tx("FAQ", "FAQ") },
];

export function ConceptBar() {
  const { t } = useLang();
  if (site.official) return null;
  return (
    <div className="concept">
      <div className="wrap">
        <b>{t(tx("Proyek konsep", "Concept project"))}</b>
        <span className="concept-long">
          {t(tx("Dwara adalah agen properti fiktif. Perumahan, harga, dan stok unit di situs ini hanya contoh.", "Dwara is a fictional agency. The estates, prices, and stock shown here are samples."))}
        </span>
        <span className="concept-short">{t(tx("Agen fiktif, semua data hanya contoh.", "Fictional agency, sample data only."))}</span>
      </div>
    </div>
  );
}

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang" role="group" aria-label="Bahasa / Language">
      <button type="button" aria-pressed={lang === "id"} onClick={() => setLang("id")}>
        ID
      </button>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
        EN
      </button>
    </div>
  );
}

/** Logo yang selalu membawa ke paling atas beranda, juga saat beranda sedang terbuka. */
function LogoLink({ size, onGo }: { size?: number; onGo?: () => void }) {
  const { t } = useLang();
  const pathname = usePathname();
  const klik = (event: MouseEvent<HTMLAnchorElement>) => {
    onGo?.();
    if (pathname !== "/" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Link ke halaman yang sama tidak selalu menggulir sampai atas, jadi digulir sendiri.
    event.preventDefault();
    keAtas();
  };
  return (
    <Link href="/" className="logo" aria-label={`${site.name}, ${t(site.descriptor)}`} onClick={klik}>
      <Mark size={size} />
      {site.name}
    </Link>
  );
}

export function Header() {
  const { t } = useLang();
  const { favs, compare } = useStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const update = () => root.toggleAttribute("data-scrolled", window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className="header">
        <div className="wrap">
          <LogoLink />
          <nav className="nav" aria-label={t(tx("Navigasi utama", "Main navigation"))}>
            {nav.map((item) => (
              <Link key={item.href} href={item.href}>
                {t(item.label)}
              </Link>
            ))}
          </nav>
          <div className="header-tools">
            <LangSwitch />
            <Link href="/bandingkan" className="icon-btn" aria-label={t(tx(`Bandingkan unit, ${compare.length} dipilih`, `Compare homes, ${compare.length} selected`))}>
              <Icon name="scale" size={19} />
              {compare.length > 0 && <span className="count">{compare.length}</span>}
            </Link>
            <Link href="/favorit" className="icon-btn" aria-label={t(tx(`Unit tersimpan, ${favs.length} unit`, `Saved homes, ${favs.length}`))}>
              <Icon name="heart" size={19} />
              {favs.length > 0 && <span className="count">{favs.length}</span>}
            </Link>
            <Link href="/#survei" className="btn btn-primary btn-sm">
              {t(tx("Jadwalkan survei", "Book a viewing"))}
            </Link>
            <button type="button" className="icon-btn menu-btn" aria-label={t(tx("Buka menu", "Open menu"))} aria-expanded={open} onClick={() => setOpen(true)}>
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>
      <div className="drawer" data-open={open ? "" : undefined} aria-hidden={!open} inert={!open}>
        <div className="drawer-top">
          <LogoLink onGo={() => setOpen(false)} />
          <button type="button" className="icon-btn" aria-label={t(tx("Tutup menu", "Close menu"))} onClick={() => setOpen(false)}>
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label={t(tx("Menu", "Menu"))}>
          {nav.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <div className="drawer-foot">
          <Link href="/#survei" className="btn btn-clay" onClick={() => setOpen(false)}>
            {t(tx("Jadwalkan survei", "Book a viewing"))}
          </Link>
        </div>
      </div>
    </>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <LogoLink size={30} />
            <p className="footer-about">
              {t(
                tx(
                  "Agen properti yang hanya memasarkan perumahan yang sudah kami datangi, ukur, dan periksa legalitasnya.",
                  "A property agency that only lists estates we have visited, measured, and checked for clean title.",
                ),
              )}
            </p>
          </div>
          <div>
            <h3>{t(tx("Perumahan", "Estates"))}</h3>
            <ul>
              {estates.map((estate) => (
                <li key={estate.slug}>
                  <Link href={`/perumahan/${estate.slug}`}>{estate.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>{t(tx("Jelajahi", "Explore"))}</h3>
            <ul>
              <li>
                <Link href="/#unit">{t(tx("Cari unit", "Find a home"))}</Link>
              </li>
              <li>
                <Link href="/#interior">{t(tx("Galeri interior", "Interior gallery"))}</Link>
              </li>
              <li>
                <Link href="/#kpr">{t(tx("Simulasi KPR", "Mortgage calculator"))}</Link>
              </li>
              <li>
                <Link href="/bandingkan">{t(tx("Bandingkan unit", "Compare homes"))}</Link>
              </li>
              <li>
                <Link href="/favorit">{t(tx("Unit tersimpan", "Saved homes"))}</Link>
              </li>
              <li>
                <Link href="/#survei">{t(tx("Jadwalkan survei", "Book a viewing"))}</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>{t(tx("Kontak", "Contact"))}</h3>
            <ul>
              <li>{t(site.contact.address)}</li>
              <li>{t(site.contact.hours)}</li>
              <li>{site.contact.email}</li>
            </ul>
          </div>
        </div>
        <div className="footer-note">
          {!site.official && (
            <p>
              {t(
                tx(
                  "Situs ini adalah proyek konsep. Dwara, nama perumahan, pengembang, harga, stok, testimoni, dan alamat di dalamnya fiktif dan dibuat sebagai contoh. Simulasi KPR memakai asumsi bunga, bukan penawaran bank.",
                  "This site is a concept project. Dwara and the estate names, developers, prices, stock, testimonials, and addresses shown are fictional samples. The mortgage calculator uses assumed rates, not a bank offer.",
                ),
              )}
            </p>
          )}
          <p>
            {t(tx("Foto rumah dan interior berasal dari Unsplash dan dipakai sesuai Lisensi Unsplash.", "House and interior photos come from Unsplash and are used under the Unsplash License."))}{" "}
            {t(tx("Dirancang dan dibangun oleh", "Designed and built by"))}{" "}
            <a href={site.studio.url} target="_blank" rel="noopener">
              {site.studio.name}
            </a>
            .
          </p>
          {/* Halaman dirender saat build, jadi tahunnya boleh berbeda dengan tahun di browser. */}
          <p suppressHydrationWarning>
            © {new Date().getFullYear()} {site.official ? site.legal : `${site.name} (${t(tx("contoh", "sample"))})`}
          </p>
        </div>
      </div>
    </footer>
  );
}
