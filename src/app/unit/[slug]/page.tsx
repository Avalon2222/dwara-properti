import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UnitView } from "@/components/pages/UnitView";
import { estateBySlug } from "@/content/estates";
import { unitBySlug, units } from "@/content/units";
import { hargaRingkas } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return units.map((unit) => ({ slug: unit.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const unit = unitBySlug((await params).slug);
  if (!unit) return {};
  const estate = estateBySlug(unit.estate);
  const title = `${unit.name}, ${estate?.name ?? ""}`;
  const description = `${unit.ringkas.id} LT ${unit.lt} m², LB ${unit.lb} m², ${unit.kt} kamar tidur. Mulai ${hargaRingkas(unit.harga)}.`;
  return { title, description, alternates: { canonical: `/unit/${unit.slug}` }, openGraph: { title, description, images: [{ url: `/foto/${unit.ext}-1440.webp` }] } };
}

export default async function Page({ params }: Props) {
  const unit = unitBySlug((await params).slug);
  if (!unit) notFound();
  return <UnitView unit={unit} />;
}
