"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { Photo } from "@/components/Photo";
import { estateBySlug, estates } from "@/content/estates";
import { site } from "@/content/site";
import { unitBySlug, unitsOf } from "@/content/units";
import { ambilTitipan, PERISTIWA } from "@/lib/jembatan";
import type { IsiSurvei } from "@/lib/jembatan";
import { berkasIcs, hariIniWib, JAM, jamTerisi, kodeSurvei, periksa, pesanSurvei, rentangTanggal, tanggalPanjang, tautanWa } from "@/lib/survei";
import type { Galat, Survei } from "@/lib/survei";
import { tx } from "@/lib/types";
import type { Text } from "@/lib/types";

const kosong: Survei = { nama: "", wa: "", estate: "", unit: "", tanggal: "", jam: "", catatan: "" };

const PESAN: Record<string, Text> = {
  "nama.wajib": tx("Isi nama Anda.", "Enter your name."),
  "wa.wajib": tx("Isi nomor WhatsApp.", "Enter your WhatsApp number."),
  "wa.format": tx("Nomor belum benar. Contoh: 0812 3456 7890.", "That number looks off. Example: 0812 3456 7890."),
  "estate.wajib": tx("Pilih perumahan yang ingin dilihat.", "Choose the estate you want to see."),
  "tanggal.wajib": tx("Pilih tanggal survei.", "Choose a date."),
  "tanggal.rentang": tx("Tanggal harus antara besok dan 45 hari ke depan.", "The date must be between tomorrow and 45 days ahead."),
  "jam.wajib": tx("Pilih jam survei.", "Choose a time."),
  "jam.penuh": tx("Jam itu sudah terisi. Pilih jam lain.", "That slot is taken. Choose another."),
};

export function Survey() {
  const { lang, t } = useLang();
  const [data, setData] = useState<Survei>(kosong);
  const [galat, setGalat] = useState<Galat>({});
  const [selesai, setSelesai] = useState(false);
  const [hariIni, setHariIni] = useState("");

  useEffect(() => {
    setHariIni(hariIniWib());
    const isi = (titipan: IsiSurvei) => {
      const unit = titipan.unit ? unitBySlug(titipan.unit) : undefined;
      const estate = unit?.estate ?? (titipan.estate && estateBySlug(titipan.estate) ? titipan.estate : "");
      setSelesai(false);
      setData((current) => ({ ...current, estate: estate || current.estate, unit: unit?.slug ?? "", jam: "" }));
    };
    const titipan = ambilTitipan<IsiSurvei>(PERISTIWA.survei);
    if (titipan) isi(titipan);
    const onSurvei = (event: Event) => isi((event as CustomEvent<IsiSurvei>).detail);
    window.addEventListener(PERISTIWA.survei, onSurvei);
    return () => window.removeEventListener(PERISTIWA.survei, onSurvei);
  }, []);

  const rentang = useMemo(() => (hariIni ? rentangTanggal(hariIni) : { min: "", max: "" }), [hariIni]);
  const terisi = useMemo(() => jamTerisi(data.estate, data.tanggal), [data.estate, data.tanggal]);
  const estate = estateBySlug(data.estate);
  const tipe = data.estate ? unitsOf(data.estate) : [];

  const set = (patch: Partial<Survei>) => {
    setData((current) => {
      const next = { ...current, ...patch };
      if (patch.estate !== undefined && patch.estate !== current.estate) next.unit = "";
      if ((patch.estate !== undefined || patch.tanggal !== undefined) && jamTerisi(next.estate, next.tanggal).includes(next.jam)) next.jam = "";
      return next;
    });
    setGalat((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key as keyof Galat];
      return next;
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const hasil = periksa(data, hariIni || hariIniWib());
    setGalat(hasil);
    if (Object.keys(hasil).length === 0) setSelesai(true);
    else document.getElementById(`survei-${Object.keys(hasil)[0]}`)?.focus();
  };

  const unduh = () => {
    const blob = new Blob([berkasIcs(data, lang)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = `survei-dwara-${data.tanggal}.ics`;
    tautan.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const salah = (kunci: keyof Galat) => (galat[kunci] ? <em className="field-error">{t(PESAN[`${kunci}.${galat[kunci]}`])}</em> : null);

  return (
    <section className="section" id="survei">
      <div className="wrap survey">
        <div className="survey-side">
          <p className="eyebrow">{t(tx("Jadwalkan survei", "Book a viewing"))}</p>
          <h2 className="display">
            {lang === "id" ? (
              <>
                Datang, lihat, <em>ukur sendiri</em>.
              </>
            ) : (
              <>
                Come, look, <em>measure it yourself</em>.
              </>
            )}
          </h2>
          <p>
            {t(
              tx(
                "Pilih perumahan dan jamnya. Konsultan kami menunggu di gerbang dengan site plan, daftar kavling tersedia, dan salinan dokumen legal.",
                "Pick an estate and a time. Our consultant will be at the gate with the site plan, the list of available lots, and copies of the legal documents.",
              ),
            )}
          </p>
          <div className="survey-photo">
            <Photo k={estate?.cover ?? "kawasan-udara"} alt={estate ? `${estate.name}, ${t(estate.area)}` : t(tx("Kawasan perumahan dari udara", "A housing estate from above"))} sizes="(max-width: 900px) 92vw, 40vw" />
            <span>
              <b>{estate ? estate.name : t(tx("Enam perumahan", "Six estates"))}</b>
              <i>{estate ? t(estate.area) : t(tx("Jabodetabek dan Bandung", "Greater Jakarta and Bandung"))}</i>
            </span>
          </div>
          <ul className="survey-points">
            <li>
              <Icon name="clock" size={18} />
              {t(tx("90 menit per perumahan, setiap hari", "90 minutes per estate, every day"))}
            </li>
            <li>
              <Icon name="shield" size={18} />
              {t(tx("Gratis dan tanpa kewajiban membeli", "Free, with no obligation to buy"))}
            </li>
          </ul>
        </div>

        {selesai ? (
          <div className="survey-done" role="status">
            <span className="done-icon">
              <Icon name="check" size={26} />
            </span>
            <p className="eyebrow">{t(tx("Jadwal siap dikirim", "Ready to send"))}</p>
            <h3 className="display">{t(tx("Tinggal satu langkah lagi.", "One step left."))}</h3>
            <dl>
              <div>
                <dt>{t(tx("Kode", "Code"))}</dt>
                <dd>{kodeSurvei(data)}</dd>
              </div>
              <div>
                <dt>{t(tx("Perumahan", "Estate"))}</dt>
                <dd>
                  {estate?.name}
                  {data.unit ? ` · ${unitBySlug(data.unit)?.name}` : ""}
                </dd>
              </div>
              <div>
                <dt>{t(tx("Waktu", "Time"))}</dt>
                <dd>
                  {tanggalPanjang(data.tanggal, lang)}, {data.jam} WIB
                </dd>
              </div>
              <div>
                <dt>{t(tx("Atas nama", "Name"))}</dt>
                <dd>{data.nama.trim()}</dd>
              </div>
            </dl>
            <div className="survey-actions">
              <a className="btn btn-clay" href={tautanWa(pesanSurvei(data, lang), site.contact.whatsapp)} target="_blank" rel="noopener">
                <Icon name="wa" size={19} />
                {t(tx("Kirim lewat WhatsApp", "Send via WhatsApp"))}
              </a>
              <button type="button" className="btn btn-line" onClick={unduh}>
                <Icon name="download" size={18} />
                {t(tx("Simpan ke kalender", "Add to calendar"))}
              </button>
            </div>
            {!site.official && (
              <p className="survey-note">
                {t(
                  tx(
                    "Ini proyek konsep, jadi WhatsApp terbuka tanpa nomor tujuan dan pesan tidak terkirim ke siapa pun.",
                    "This is a concept project, so WhatsApp opens without a recipient and the message is not sent to anyone.",
                  ),
                )}
              </p>
            )}
            <button type="button" className="link" onClick={() => setSelesai(false)}>
              {t(tx("Ubah jadwal", "Change the booking"))}
            </button>
          </div>
        ) : (
          <form className="survey-form" onSubmit={submit} noValidate>
            <div className="form-row">
              <label className="field">
                <span>{t(tx("Nama", "Name"))}</span>
                <input id="survei-nama" type="text" autoComplete="name" value={data.nama} onChange={(event) => set({ nama: event.target.value })} maxLength={60} aria-invalid={Boolean(galat.nama)} />
                {salah("nama")}
              </label>
              <label className="field">
                <span>{t(tx("Nomor WhatsApp", "WhatsApp number"))}</span>
                <input id="survei-wa" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" value={data.wa} onChange={(event) => set({ wa: event.target.value })} maxLength={20} aria-invalid={Boolean(galat.wa)} />
                {salah("wa")}
              </label>
            </div>
            <div className="form-row">
              <label className="field">
                <span>{t(tx("Perumahan", "Estate"))}</span>
                <select id="survei-estate" value={data.estate} onChange={(event) => set({ estate: event.target.value })} aria-invalid={Boolean(galat.estate)}>
                  <option value="">{t(tx("Pilih perumahan", "Choose an estate"))}</option>
                  {estates.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.name} · {t(item.area)}
                    </option>
                  ))}
                </select>
                {salah("estate")}
              </label>
              <label className="field">
                <span>
                  {t(tx("Tipe yang diminati", "Type of interest"))} <i>{t(tx("(opsional)", "(optional)"))}</i>
                </span>
                <select value={data.unit} onChange={(event) => set({ unit: event.target.value })} disabled={!data.estate}>
                  <option value="">{t(tx("Semua tipe", "Any type"))}</option>
                  {tipe.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>{t(tx("Tanggal", "Date"))}</span>
              <input id="survei-tanggal" type="date" min={rentang.min} max={rentang.max} value={data.tanggal} onChange={(event) => set({ tanggal: event.target.value })} aria-invalid={Boolean(galat.tanggal)} />
              {salah("tanggal")}
            </label>
            <fieldset className="slots">
              <legend>
                {t(tx("Jam (WIB)", "Time (WIB)"))}
                {data.estate && data.tanggal && terisi.length > 0 && <i>{t(tx(`${terisi.length} jam sudah terisi`, `${terisi.length} ${terisi.length > 1 ? "slots" : "slot"} taken`))}</i>}
              </legend>
              <div>
                {JAM.map((jam, index) => {
                  const penuh = terisi.includes(jam);
                  return (
                    <button type="button" key={jam} id={index === 0 ? "survei-jam" : undefined} aria-pressed={data.jam === jam} disabled={penuh} onClick={() => set({ jam })}>
                      {jam}
                      {penuh && <span>{t(tx("penuh", "full"))}</span>}
                    </button>
                  );
                })}
              </div>
              {salah("jam")}
            </fieldset>
            <label className="field">
              <span>
                {t(tx("Catatan", "Note"))} <i>{t(tx("(opsional)", "(optional)"))}</i>
              </span>
              <textarea rows={3} value={data.catatan} onChange={(event) => set({ catatan: event.target.value })} maxLength={300} placeholder={t(tx("Misalnya: datang bersama orang tua, ingin melihat kavling dekat taman.", "For example: coming with my parents, would like to see lots near the park."))} />
            </label>
            <button type="submit" className="btn btn-primary survey-submit">
              {t(tx("Siapkan jadwal survei", "Prepare my viewing"))}
              <Icon name="arrow" size={18} />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
