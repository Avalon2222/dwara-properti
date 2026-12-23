"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Icon, Mark } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Photo } from "@/components/Photo";
import { site } from "@/content/site";
import { unitBySlug } from "@/content/units";
import { jawab } from "@/lib/chat/mesin";
import type { Aksi, Answer, Turn } from "@/lib/chat/mesin";
import { hargaRingkas, rupiahRingkas } from "@/lib/format";
import { bukaKpr, bukaSurvei, terapkanFilter } from "@/lib/jembatan";
import { cicilanAwal, estateOf, jumlahKamar, labelStatus } from "@/lib/ringkas";
import { tx } from "@/lib/types";

type Pesan = { role: "user" | "assistant"; text: string; answer?: Answer };

const KUNCI = "dwara:obrolan";
const PANJANG = 600;

/** Teks yang dikirim ke server. Nama tipe di kartu ikut supaya "cicilannya berapa?" tahu yang dimaksud. */
function keGiliran(pesan: Pesan): Turn {
  const nama = (pesan.answer?.units ?? []).map((slug) => unitBySlug(slug)?.name).filter(Boolean);
  return { role: pesan.role, text: nama.length ? `${pesan.text}\n[${nama.join("; ")}]` : pesan.text };
}

export function Chat() {
  const { lang, t } = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [isi, setIsi] = useState("");
  const [tunggu, setTunggu] = useState(false);
  const [siap, setSiap] = useState(false);
  const ujung = useRef<HTMLDivElement>(null);
  const kolom = useRef<HTMLInputElement>(null);
  const salam = useMemo(() => jawab([], lang), [lang]);

  useEffect(() => {
    try {
      const simpanan = window.sessionStorage.getItem(KUNCI);
      if (simpanan) setPesan((JSON.parse(simpanan) as Pesan[]).slice(-40));
    } catch {
      // Riwayat rusak atau penyimpanan diblokir: mulai dari kosong.
    }
    setSiap(true);
  }, []);

  useEffect(() => {
    if (!siap) return;
    try {
      window.sessionStorage.setItem(KUNCI, JSON.stringify(pesan.slice(-40)));
    } catch {
      // Tanpa penyimpanan, obrolan tetap jalan selama halaman terbuka.
    }
  }, [pesan, siap]);

  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset.chat = "open";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    if (window.matchMedia("(pointer: fine)").matches) kolom.current?.focus();
    return () => {
      delete document.documentElement.dataset.chat;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) ujung.current?.scrollIntoView({ block: "end" });
  }, [open, pesan, tunggu]);

  const kecil = () => window.matchMedia("(max-width: 640px)").matches;

  async function kirim(teks: string) {
    const bersih = teks.trim().slice(0, PANJANG);
    if (!bersih || tunggu) return;
    const berikut: Pesan[] = [...pesan, { role: "user", text: bersih }];
    setPesan(berikut);
    setIsi("");
    setTunggu(true);
    const turns = berikut.slice(-10).map(keGiliran);
    let answer: Answer;
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turns, lang }) });
      if (response.status === 429) {
        answer = { niat: "lain", text: t(tx("Pesannya terlalu banyak dalam waktu singkat. Coba lagi beberapa menit lagi.", "Too many messages in a short time. Please try again in a few minutes.")) };
      } else if (!response.ok) {
        throw new Error(String(response.status));
      } else {
        answer = (await response.json()) as Answer;
      }
    } catch {
      // Server tidak terjangkau: mesin yang sama dijalankan di peramban.
      answer = jawab(turns, lang);
    }
    setPesan((kini) => [...kini, { role: "assistant", text: answer.text, answer }]);
    setTunggu(false);
  }

  function jalankan(aksi: Aksi) {
    setOpen(false);
    if (aksi.kind === "filter") terapkanFilter(aksi.filter);
    else if (aksi.kind === "kpr") bukaKpr(aksi.isi);
    else if (aksi.kind === "survei") bukaSurvei(aksi.isi);
    else router.push(aksi.href);
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void kirim(isi);
  };

  const daftar: Pesan[] = [{ role: "assistant", text: salam.text, answer: salam }, ...pesan];
  const perBulan = t(tx("/bln", "/mo"));

  return (
    <>
      <button type="button" className="chat-fab" aria-expanded={open} aria-controls="chat-panel" onClick={() => setOpen(true)} data-hidden={open ? "" : undefined}>
        <Icon name="chat" size={22} />
        <span>{t(tx(`Tanya ${site.assistant}`, `Ask ${site.assistant}`))}</span>
      </button>

      <section id="chat-panel" className="chat-panel" role="dialog" aria-label={t(tx(`Obrolan dengan ${site.assistant}`, `Chat with ${site.assistant}`))} data-open={open ? "" : undefined} inert={!open}>
        <header className="chat-head">
          <span className="chat-avatar">
            <Mark size={22} />
          </span>
          <div>
            <b>{site.assistant}</b>
            <span>{t(tx(`Asisten ${site.name} · proyek konsep`, `${site.name} assistant · concept project`))}</span>
          </div>
          {pesan.length > 0 && (
            <button type="button" className="chat-reset" onClick={() => setPesan([])} aria-label={t(tx("Mulai obrolan dari awal", "Start the chat over"))}>
              {t(tx("Ulang", "Reset"))}
            </button>
          )}
          <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label={t(tx("Tutup obrolan", "Close chat"))}>
            <Icon name="close" size={20} />
          </button>
        </header>

        <div className="chat-body" aria-live="polite">
          {daftar.map((item, index) => {
            const answer = item.answer;
            const terakhir = index === daftar.length - 1;
            return (
              <div key={index} className="chat-turn" data-role={item.role}>
                <p className="chat-bubble">{item.text}</p>
                {answer?.units && answer.units.length > 0 && (
                  <ul className="chat-units">
                    {answer.units.map((slug) => {
                      const unit = unitBySlug(slug);
                      if (!unit) return null;
                      return (
                        <li key={slug}>
                          <Link
                            href={`/unit/${unit.slug}`}
                            className="chat-unit"
                            onClick={() => {
                              if (kecil()) setOpen(false);
                            }}
                          >
                            <Photo k={unit.ext} alt="" sizes="96px" className="chat-unit-foto" />
                            <span>
                              <b>{unit.name}</b>
                              <i>
                                {estateOf(unit).name} · {jumlahKamar(unit, lang)} · {labelStatus(unit, lang)}
                              </i>
                              <em>
                                {hargaRingkas(unit.harga, lang)}
                                <small>
                                  {rupiahRingkas(cicilanAwal(unit), lang)}
                                  {perBulan}
                                </small>
                              </em>
                            </span>
                            <Icon name="chevron" size={16} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {answer?.card && (
                  <div className="chat-card">
                    <b>{answer.card.title}</b>
                    <dl>
                      {answer.card.lines.map((baris) => (
                        <div key={baris.label}>
                          <dt>{baris.label}</dt>
                          <dd>{baris.value}</dd>
                        </div>
                      ))}
                    </dl>
                    {answer.card.total && (
                      <p className="chat-total">
                        <span>{answer.card.total.label}</span>
                        <b>{answer.card.total.value}</b>
                      </p>
                    )}
                    {answer.card.note && <p className="chat-note">{answer.card.note}</p>}
                  </div>
                )}
                {answer?.table && (
                  <div className="chat-card chat-table">
                    <table>
                      <thead>
                        <tr>
                          <td />
                          {answer.table.names.map((nama) => (
                            <th key={nama} scope="col">
                              {nama}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {answer.table.rows.map((baris) => (
                          <tr key={baris.label}>
                            <th scope="row">{baris.label}</th>
                            {baris.values.map((nilai, kolomKe) => (
                              <td key={kolomKe}>{nilai}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {answer?.actions && answer.actions.length > 0 && (
                  <div className="chat-actions">
                    {answer.actions.map((aksi, urutan) => (
                      <button key={aksi.label} type="button" className={urutan === 0 ? "btn btn-clay btn-sm" : "btn btn-line btn-sm"} onClick={() => jalankan(aksi)}>
                        {aksi.label}
                      </button>
                    ))}
                  </div>
                )}
                {terakhir && !tunggu && answer?.hints && answer.hints.length > 0 && (
                  <div className="chat-hints">
                    {answer.hints.map((saran) => (
                      <button key={saran} type="button" onClick={() => void kirim(saran)}>
                        {saran}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {tunggu && (
            <div className="chat-turn" data-role="assistant">
              <p className="chat-bubble chat-typing" aria-label={t(tx(`${site.assistant} sedang mengetik`, `${site.assistant} is typing`))}>
                <i />
                <i />
                <i />
              </p>
            </div>
          )}
          <div ref={ujung} />
        </div>

        <form className="chat-form" onSubmit={onSubmit}>
          <input
            ref={kolom}
            value={isi}
            onChange={(event) => setIsi(event.target.value)}
            maxLength={PANJANG}
            placeholder={t(tx("Tulis pertanyaan Anda", "Type your question"))}
            aria-label={t(tx("Pertanyaan Anda", "Your question"))}
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" disabled={!isi.trim() || tunggu} aria-label={t(tx("Kirim", "Send"))}>
            <Icon name="send" size={18} />
          </button>
          <p>{t(tx("Angka dihitung dari data contoh di situs ini, bukan penawaran resmi.", "Figures come from the sample data on this site, not an official offer."))}</p>
        </form>
      </section>
    </>
  );
}
