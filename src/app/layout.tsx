import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Chat } from "@/components/Chat";
import { ConceptBar, Footer, Header } from "@/components/Chrome";
import { CompareTray } from "@/components/CompareTray";
import { LangProvider } from "@/components/LangProvider";
import { StoreProvider } from "@/components/Store";
import { site } from "@/content/site";
import "@/styles/base.css";
import "@/styles/film.css";
import "@/styles/home.css";
import "@/styles/pages.css";
import "@/styles/chat.css";

const sans = localFont({ src: "../fonts/plus-jakarta-sans.woff2", variable: "--font-sans", weight: "200 800", display: "swap" });
const display = localFont({
  src: [
    { path: "../fonts/cormorant-garamond.woff2", weight: "300 700", style: "normal" },
    { path: "../fonts/cormorant-garamond-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
});

const url =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const title = `${site.name} · Agen properti perumahan pilihan`;
const description = site.official
  ? "Enam perumahan pilihan di Jabodetabek dan Bandung. Lihat unit dan interiornya, hitung KPR, bandingkan tipe, lalu jadwalkan survei."
  : "Proyek konsep website agen properti: tur rumah yang digerakkan gulir, pencarian unit, denah dan site plan interaktif, simulasi KPR, dan asisten AI. Nama dan data di dalamnya hanya contoh.";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: title, template: `%s · ${site.name}` },
  description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title,
    description,
    url: "/",
    locale: "id_ID",
    alternateLocale: ["en_US"],
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
  // Selama masih demo, mesin pencari diminta tidak mengindeks.
  robots: site.official ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f7f4ee", width: "device-width", initialScale: 1, colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${sans.variable} ${display.variable}`}>
      <body>
        <LangProvider>
          <StoreProvider>
            <a className="skip" href="#main">
              Skip to content
            </a>
            <ConceptBar />
            <Header />
            <main id="main">{children}</main>
            <Footer />
            <CompareTray />
            <Chat />
          </StoreProvider>
        </LangProvider>
      </body>
    </html>
  );
}
