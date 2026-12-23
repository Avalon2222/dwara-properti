import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EstateView } from "@/components/pages/EstateView";
import { estateBySlug, estates } from "@/content/estates";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return estates.map((estate) => ({ slug: estate.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const estate = estateBySlug((await params).slug);
  if (!estate) return {};
  return {
    title: `${estate.name}, ${estate.area.id}`,
    description: estate.about.id,
    alternates: { canonical: `/perumahan/${estate.slug}` },
    openGraph: { title: `${estate.name}, ${estate.area.id}`, description: estate.tagline.id, images: [{ url: `/foto/${estate.cover}-1440.webp` }] },
  };
}

export default async function Page({ params }: Props) {
  const estate = estateBySlug((await params).slug);
  if (!estate) notFound();
  return <EstateView estate={estate} />;
}
