"use client";

import { Icon } from "@/components/Icon";
import { useLang } from "@/components/LangProvider";
import { faq } from "@/content/faq";
import { agents, steps, voices } from "@/content/people";
import { tx } from "@/lib/types";

export function Process() {
  const { lang, t } = useLang();
  return (
    <section className="section tone-green" id="proses">
      <div className="wrap">
        <header className="section-head">
          <div>
            <p className="eyebrow">{t(tx("Cara beli", "How to buy"))}</p>
            <h2 className="display">
              {lang === "id" ? (
                <>
                  Enam langkah, <em>satu pendamping</em>.
                </>
              ) : (
                <>
                  Six steps, <em>one guide</em>.
                </>
              )}
            </h2>
          </div>
          <p>
            {t(
              tx(
                "Dari obrolan pertama sampai kunci di tangan, Anda berurusan dengan satu konsultan yang sama. Tidak ada biaya jasa untuk pembeli.",
                "From the first chat to keys in hand, you deal with the same consultant. Buyers pay no agency fee.",
              ),
            )}
          </p>
        </header>
        <ol className="steps">
          {steps.map((step, index) => (
            <li key={step.title.id}>
              <span className="step-no">{String(index + 1).padStart(2, "0")}</span>
              <span className="step-icon">
                <Icon name={step.icon} size={22} />
              </span>
              <h3>{t(step.title)}</h3>
              <p>{t(step.body)}</p>
              <span className="step-time">
                <Icon name="clock" size={15} />
                {t(step.lama)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Voices() {
  const { lang, t } = useLang();
  return (
    <section className="section tone-sand" id="cerita">
      <div className="wrap">
        <header className="section-head">
          <div>
            <p className="eyebrow">{t(tx("Cerita pembeli", "Buyer stories"))}</p>
            <h2 className="display">
              {lang === "id" ? (
                <>
                  Yang mereka ingat <em>setelah pindah</em>.
                </>
              ) : (
                <>
                  What they remember <em>after moving in</em>.
                </>
              )}
            </h2>
          </div>
          <p>{t(tx("Kutipan dan nama di bagian ini contoh, untuk memperlihatkan tata letak testimoni dan profil konsultan.", "The quotes and names here are samples, shown to illustrate the testimonial and consultant layout."))}</p>
        </header>
        <div className="voices">
          {voices.map((voice) => (
            <figure key={voice.name} className="voice">
              <span className="voice-mark display" aria-hidden="true">
                “
              </span>
              <blockquote>{t(voice.quote)}</blockquote>
              <figcaption>
                <b>{voice.name}</b>
                <span>{t(voice.detail)}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="agents">
          <h3 className="display">{t(tx("Konsultan yang akan menemani Anda", "The consultants who will walk with you"))}</h3>
          <ul>
            {agents.map((agent) => (
              <li key={agent.name}>
                <span className="avatar" aria-hidden="true">
                  {agent.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <div>
                  <b>{agent.name}</b>
                  <span>{t(agent.area)}</span>
                  <i>
                    {agent.tahun} {t(tx("tahun pengalaman", "years of experience"))} · {t(agent.fokus)}
                  </i>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  const { lang, t } = useLang();
  return (
    <section className="section" id="faq">
      <div className="wrap faq-wrap">
        <header className="faq-head">
          <p className="eyebrow">FAQ</p>
          <h2 className="display">
            {lang === "id" ? (
              <>
                Yang paling sering <em>ditanyakan</em>.
              </>
            ) : (
              <>
                What people <em>ask most</em>.
              </>
            )}
          </h2>
          <p>
            {t(tx("Belum terjawab? Tanyakan ke Dara, asisten di pojok kanan bawah. Ia bisa mencari unit, menghitung cicilan, dan menyiapkan jadwal survei.", "Still unsure? Ask Dara, the assistant in the bottom-right corner. She can find homes, work out instalments, and prepare a viewing."))}
          </p>
        </header>
        <div className="faq-list">
          {faq.map((item, index) => (
            <details key={item.id} open={index === 0}>
              <summary>
                <span>{t(item.q)}</span>
                <Icon name="plus" size={20} />
              </summary>
              <p>{t(item.a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
