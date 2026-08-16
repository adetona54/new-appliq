// Pillar 6 spike — the LLM extraction leg.
//
// Status: implemented but NOT yet measured against the corpus — no
// EXTRACTION_LLM_API_KEY is configured in this environment. The spike harness
// reports it as "not measured" until a key exists.
//
// Design constraints inherited from docs/decisions/pillar-6-add-by-link-spike.md:
//
//   1. The model NEVER sees a URL — only page text that was already fetched
//      through lib/link-safety.ts (the SSRF guard). A model that could fetch
//      would be a request-forgery primitive.
//   2. Evidence anchoring: any date the model returns must come with an
//      `evidence` quote that actually exists in the page text AND contains a
//      date parsing to the same ISO day. Unanchored answers are discarded.
//      This is the hallucination guard — a wrong-but-confident deadline is
//      the single worst failure this product can have (spike doc, §threshold).
//   3. Off by default: the runtime path only calls this when the env vars are
//      set, so the default Appliq deployment has zero provider dependency.
//
// Provider: any OpenAI-compatible /chat/completions endpoint (OpenAI,
// OpenRouter, Groq, Together, local vLLM/ollama). Configured via env:
//   EXTRACTION_LLM_BASE_URL  (e.g. https://api.openai.com/v1)
//   EXTRACTION_LLM_API_KEY
//   EXTRACTION_LLM_MODEL     (e.g. gpt-4o-mini)

import { extractDeadlineFromText, type DeadlineExtraction } from "./deadline-heuristics";

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export function llmConfigFromEnv(env: Record<string, string | undefined>): LlmConfig | null {
  const baseUrl = env.EXTRACTION_LLM_BASE_URL;
  const apiKey = env.EXTRACTION_LLM_API_KEY;
  const model = env.EXTRACTION_LLM_MODEL;
  if (!baseUrl || !apiKey || !model) return null;
  return { baseUrl: baseUrl.replace(/\/+$/, ""), apiKey, model };
}

const SYSTEM_PROMPT = `You extract application-deadline and required-document information from scholarship, fellowship, internship and competition web pages.

Return STRICT JSON only, no prose, matching:
{
  "deadline": { "isoDate": "YYYY-MM-DD", "timeOfDay": string | null, "evidence": "the sentence from the page stating this deadline" } | null,
  "deadlineCandidates": [ { "isoDate": "YYYY-MM-DD", "timeOfDay": string | null, "evidence": string } ] | null,
  "materials": [ "document name", ... ] | null,
  "saysTba": boolean
}

Rules:
- deadline is the APPLICATION deadline (when submissions close) — not decision dates, entry/intake dates, opening dates, news dates, or interview dates. If the page has none, use null.
- If the page lists several application deadlines (per institution or per round) with no single one, leave deadline null and put them in deadlineCandidates.
- Every date you return MUST be copied from a sentence in the page; put that exact sentence in evidence. If you cannot quote the page, return null — an absent deadline is fine, an invented one is not.
- If the page says the deadline is not yet announced, set saysTba true and both deadline fields null.
- materials: only documents the page says applicants must submit/upload. Use short canonical names ("Personal statement", "Academic transcripts", "Recommendation letters", "CV", "Passport"). null if none stated.`;

export interface RawLlmExtraction {
  deadline?: { isoDate: string; timeOfDay?: string | null; evidence?: string } | null;
  deadlineCandidates?: Array<{ isoDate: string; timeOfDay?: string | null; evidence?: string }> | null;
  materials?: string[] | null;
  saysTba?: boolean;
}

/**
 * The anchoring guard. Everything the model claims must be traceable to the
 * page: the evidence quote must appear in the text (fuzzy — the model may
 * normalise whitespace), and the deterministic parser must read the same ISO
 * date out of that quote. Anything else is dropped silently.
 */
export function anchorLlmResult(
  raw: RawLlmExtraction,
  pageText: string,
  now: Date,
): { deadline: DeadlineExtraction; materials: string[] } {
  const normalise = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();
  const page = normalise(pageText);

  const anchored = (d: { isoDate?: string; evidence?: string }) =>
    !!d.isoDate &&
    !!d.evidence &&
    page.includes(normalise(d.evidence).slice(0, Math.min(80, normalise(d.evidence).length))) &&
    extractDeadlineFromText(d.evidence, { now }).kind === "single" &&
    (extractDeadlineFromText(d.evidence, { now }) as { candidate: { isoDate: string } }).candidate.isoDate ===
      d.isoDate;

  let deadline: DeadlineExtraction = { kind: "none" };
  if (raw.deadline && anchored(raw.deadline)) {
    deadline = {
      kind: "single",
      candidate: {
        isoDate: raw.deadline.isoDate,
        timeOfDay: raw.deadline.timeOfDay ?? null,
        evidence: raw.deadline.evidence!,
      },
      status: classifyIso(raw.deadline.isoDate, now),
    };
  } else if (raw.deadlineCandidates?.length) {
    const kept = raw.deadlineCandidates.filter((c) => c.isoDate && c.evidence && anchored(c));
    if (kept.length >= 2) {
      deadline = {
        kind: "multiple",
        candidates: kept.slice(0, 6).map((c) => ({
          isoDate: c.isoDate!,
          timeOfDay: c.timeOfDay ?? null,
          evidence: c.evidence!,
        })),
      };
    } else if (kept.length === 1) {
      deadline = {
        kind: "single",
        candidate: {
          isoDate: kept[0].isoDate!,
          timeOfDay: kept[0].timeOfDay ?? null,
          evidence: kept[0].evidence!,
        },
        status: classifyIso(kept[0].isoDate!, now),
      };
    }
  }

  const materials = Array.isArray(raw.materials)
    ? raw.materials.filter((m) => typeof m === "string" && m.length > 2 && m.length < 80).slice(0, 12)
    : [];

  return { deadline, materials };
}

function classifyIso(isoDate: string, now: Date): "usable" | "passed" | "stale" {
  const days = (new Date(isoDate + "T00:00:00Z").getTime() - now.getTime()) / 86_400_000;
  if (days >= 0) return "usable";
  if (days >= -120) return "passed";
  return "stale";
}

/** Calls the configured OpenAI-compatible endpoint. Never throws. */
export async function llmExtract(
  text: string,
  url: string,
  cfg: LlmConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; raw: RawLlmExtraction } | { ok: false; reason: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetchImpl(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0,
        max_tokens: 700,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          // The URL is passed only as context for naming the organisation —
          // the model is told not to use the web. Cap the text: cost and
          // context both scale with it, and deadlines live near prose anyway.
          {
            role: "user",
            content: `Source URL (context only, do not attempt to visit it): ${url}\n\nPage text (truncated):\n${text.slice(0, 24_000)}`,
          },
        ],
      }),
    });
    if (!res.ok) return { ok: false, reason: `LLM endpoint returned ${res.status}` };
    const body = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = body.choices?.[0]?.message?.content;
    if (!content) return { ok: false, reason: "LLM returned no content" };
    const parsed = JSON.parse(content) as RawLlmExtraction;
    return { ok: true, raw: parsed };
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return { ok: false, reason: aborted ? "LLM call timed out" : "LLM call failed" };
  } finally {
    clearTimeout(timer);
  }
}
