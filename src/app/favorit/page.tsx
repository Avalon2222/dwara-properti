import type { Metadata } from "next";
import { FavView } from "@/components/pages/CompareView";

export const metadata: Metadata = { title: "Unit tersimpan", description: "Daftar pendek tipe rumah yang Anda simpan di peramban ini.", alternates: { canonical: "/favorit" } };

export default function Page() {
  return <FavView />;
}
