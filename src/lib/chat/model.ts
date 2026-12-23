import type { Lang } from "../types.ts";
import { bacaPersen, bacaUang, bacaUnit, rapi } from "./baca.ts";
import { fakta, isiKartu, petunjuk } from "./fakta.ts";
import { jawab } from "./mesin.ts";
import type { Answer, Niat, Turn } from "./mesin.ts";

const API_URL = process.env.CHAT_API_URL || "https://api.groq.com/openai/v1/chat/completions";

/** Dicoba berurutan. Kuota dihitung per model, jadi tiap model menambah kapasitas. */
const MODELS: { id: string; extra: Record<string, unknown> }[] = [
  { id: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { id: "openai/gpt-oss-20b", extra: { reasoning_effort: "low" } },
  { id: "qwen/qwen3.8-27b", extra: { reasoning_effort: "none" } },
];

const DEADLINE_MS = 20_000;
const PER_CALL_MS = 11_000;

/** Jawaban yang isinya tidak boleh diubah sedikit pun, jadi tidak perlu lewat model. */
const TANPA_MODEL = new Set<Niat>(["sapa", "konsep", "kontak"]);

const replySchema = {
  type: "object",
  additionalProperties: false,
  required: ["reply"],
  properties: { reply: { type: "string" } },
} as const;

const JANJI = /pasti (?:naik|untung|disetujui|lolos|cuan|laku)|dijamin|guarantee|will definitely|sure to (?:rise|increase)|risk[- ]free|tanpa risiko|bebas risiko/;
const NOMOR = /(?<!\d)(?:\+?62|0)8\d{7,}/;
const RESMI = /(?:agen|perusahaan) (?:resmi|sungguhan|terdaftar)|berizin|licensed|registered (?:agency|company)|officially (?:licensed|registered)/;

const dekat = (nilai: number, daftar: number[]) => daftar.some((satu) => Math.abs(satu - nilai) <= Math.max(satu, nilai) * 0.006);

/**
 * Memeriksa balasan model. Null berarti tidak layak tampil: ada nominal, persen, atau
 * tipe rumah yang tidak dikenal, atau ada janji yang tidak boleh diberikan.
 */
export function bacaBalasan(content: string, answer: Answer, turns: Turn[], lang: Lang): string | null {
  let parsed: { reply?: unknown };
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed.reply !== "string") return null;
  const text = parsed.reply
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/\*\*|^#+\s*|^\s*[-*•]\s+/gm, "")
    .replace(/\s*\n+\s*/g, " ")
    .trim();
  if (text.length < 20 || text.length > 900) return null;
  // Kartu dan tabel sudah memuat rinciannya, jadi pengantarnya harus tetap ringkas.
  const berkartu = Boolean(answer.units?.length || answer.card || answer.table);
  if (berkartu && text.length > Math.max(260, answer.text.length * 1.6)) return null;

  const balasan = rapi(text);
  const pengunjung = rapi(turns.filter((turn) => turn.role === "user").map((turn) => turn.text).join("\n"));
  const sumber = rapi([fakta(lang), answer.text, isiKartu(answer, lang)].join("\n"));

  const uangDikenal = [...bacaUang(sumber), ...bacaUang(pengunjung)].map((uang) => uang.nilai);
  if (bacaUang(balasan).some((uang) => !dekat(uang.nilai, uangDikenal))) return null;
  const persenDikenal = [...bacaPersen(sumber), ...bacaPersen(pengunjung)];
  if (bacaPersen(balasan).some((persen) => !persenDikenal.includes(persen))) return null;

  if (JANJI.test(balasan) || NOMOR.test(balasan.replace(/[\s.-]/g, "")) || (RESMI.test(balasan) && !/bukan|not|konsep|concept/.test(balasan))) return null;

  if (answer.niat !== "lain") {
    // Tipe yang disebut harus tipe yang memang sedang dibahas.
    const dibahas = new Set(bacaUnit(rapi([answer.text, isiKartu(answer, lang)].join("\n")) + "\n" + pengunjung).map((unit) => unit.slug));
    if (bacaUnit(balasan).some((unit) => !dibahas.has(unit.slug))) return null;
  }
  return text;
}

/** Model yang kena batas kuota diistirahatkan sampai batasnya pulih. */
const restingUntil = new Map<string, number>();

/**
 * Satu permintaan per pesan. Mesin menghitung jawaban, kartu, dan tombolnya lebih dulu.
 * Model hanya menulis ulang kalimat pembukanya. Kalau semua model gagal atau balasannya
 * ditolak pemeriksaan, kalimat dari mesin yang dipakai.
 */
export async function balas(turns: Turn[], lang: Lang, key: string | undefined): Promise<Answer & { mode: "ai" | "quick" }> {
  const answer = jawab(turns, lang);
  if (!key || TANPA_MODEL.has(answer.niat)) return { mode: "quick", ...answer };

  const log: string[] = [];
  const deadline = Date.now() + DEADLINE_MS;
  const messages = [{ role: "system", content: petunjuk(answer, lang) }, ...turns.map((turn) => ({ role: turn.role, content: turn.text }))];

  for (const model of MODELS) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;
    if ((restingUntil.get(model.id) ?? 0) > Date.now()) {
      log.push(`${model.id}=resting`);
      continue;
    }
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: model.id,
          temperature: 0.3,
          max_completion_tokens: 600,
          messages,
          response_format: { type: "json_schema", json_schema: { name: "dwara_reply", strict: true, schema: replySchema } },
          ...model.extra,
        }),
        signal: AbortSignal.timeout(Math.min(PER_CALL_MS, remaining)),
      });
      if (!response.ok) {
        log.push(`${model.id}=${response.status}`);
        if (response.status === 429) restingUntil.set(model.id, Date.now() + Math.min(60, Math.max(5, Number(response.headers.get("retry-after")) || 20)) * 1000);
        if (response.status === 401 || response.status === 403) break;
        continue;
      }
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const text = bacaBalasan(data.choices?.[0]?.message?.content ?? "", answer, turns, lang);
      log.push(`${model.id}=${text ? "ok" : "rejected"}`);
      if (text) {
        console.log(`[chat] ai ${answer.niat} ${log.join(" ")}`);
        return { mode: "ai", ...answer, text };
      }
    } catch (error) {
      log.push(`${model.id}=${error instanceof Error ? error.name : "error"}`);
    }
  }
  console.log(`[chat] quick ${answer.niat} ${log.join(" ")}`);
  return { mode: "quick", ...answer };
}
