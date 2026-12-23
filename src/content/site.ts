import { tx } from "../lib/types.ts";

export const site = {
  name: "Dwara",
  legal: "PT Dwara Griya Nusantara",
  descriptor: tx("Agen properti perumahan", "Residential property agency"),
  tagline: tx("Pintu menuju rumah yang tepat.", "The door to the right home."),
  /**
   * Sakelar demo. Selama false: keterangan proyek konsep tampil, tombol WhatsApp
   * terbuka tanpa nomor tujuan, dan mesin pencari diminta tidak mengindeks.
   */
  official: false,
  contact: {
    whatsapp: "",
    email: "halo@dwara.example",
    address: tx("Galeri pemasaran: Jl. Contoh Raya No. 12, Jakarta Selatan", "Sales gallery: Jl. Contoh Raya No. 12, South Jakarta"),
    hours: tx("Setiap hari, 09.00 sampai 18.00 WIB", "Daily, 09.00 to 18.00 WIB"),
  },
  studio: { name: "ADFA STONES", url: "https://adfa-stones.vercel.app/?ref=dwara-properti" },
  assistant: "Dara",
};

/** Asumsi simulasi KPR. Bukan penawaran bank. */
export const kprDefault = { dpPersen: 20, tenorTahun: 15, bungaFix: 4.9, tahunFix: 3, bungaFloating: 11 };
