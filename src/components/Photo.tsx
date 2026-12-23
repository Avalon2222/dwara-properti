import foto from "@/content/foto.json";

const ukuran = foto as unknown as Record<string, number[]>;

type Props = { k: string; alt: string; sizes?: string; eager?: boolean; className?: string };

/** Foto dari `public/foto` dengan dua ukuran, supaya ponsel tidak mengunduh berkas besar. */
export function Photo({ k, alt, sizes = "(max-width: 760px) 100vw, 50vw", eager = false, className = "photo" }: Props) {
  const size = ukuran[k] ?? [1440, 960];
  return (
    <img
      className={className}
      src={`/foto/${k}-1440.webp`}
      srcSet={`/foto/${k}-720.webp 720w, /foto/${k}-1440.webp 1440w`}
      sizes={sizes}
      width={size[0]}
      height={size[1]}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
