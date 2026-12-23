import type { Metadata } from "next";
import { CompareView } from "@/components/pages/CompareView";

export const metadata: Metadata = { title: "Bandingkan unit", description: "Bandingkan sampai tiga tipe rumah berdampingan: harga, cicilan, luas, kamar, dan stok kavling.", alternates: { canonical: "/bandingkan" } };

export default function Page() {
  return <CompareView />;
}
