import Link from "next/link";

export default function NotFound() {
  return (
    <article className="page">
      <div className="wrap">
        <div className="empty">
          <p className="display">Halaman ini tidak ditemukan.</p>
          <p>Alamatnya mungkin berubah, atau unitnya sudah tidak dipasarkan.</p>
          <Link href="/" className="btn btn-primary">
            Kembali ke beranda
          </Link>
        </div>
      </div>
    </article>
  );
}
