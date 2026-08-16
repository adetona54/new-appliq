import { OpportunityType } from "@prisma/client";
import { checkUrlSafe } from "@/lib/link-safety";
import { htmlToText } from "@/lib/html-text";
import { extractDeadlineFromText, extractMaterialsFromText, type DeadlineExtraction } from "@/lib/deadline-heuristics";
import { anchorLlmResult, llmConfigFromEnv, llmExtract } from "@/lib/llm-extract";

// Pillar 6 (Add by Link).
//
// The extraction strategy question (CLAUDE.md §9.6) was settled by the corpus
// spike — see docs/decisions/pillar-6-add-by-link-spike.md and
// docs/spike/results.md. What ships here is the measured winner:
//
//   fetch through the SSRF guard → generic heuristics over the static text
//   (100% exact / 0% wrong-but-confident on the 44-page corpus) → optional
//   LLM enrichment BEHIND the same evidence-anchoring guard when configured →
//   the user confirms; nothing is auto-created.
//
// Per-programme rules were measured at zero marginal value and are not built.
// JS-rendered pages (Chevening, CSC, Gates Cambridge at spike time) honestly
// return "nothing readable" — rendering them is a separate, future workstream.

const FETCH_TIMEOUT_MS = 8000;
// Enough for a <head>; guards against being handed a multi-GB response.
const MAX_BYTES = 512 * 1024;

/** What the heuristics (or an anchored LLM pass) read off the page. Plain JSON — crosses the action boundary. */
export interface FoundDeadline {
  kind: "single" | "multiple";
  /** single */
  isoDate?: string;
  timeOfDay?: string | null;
  /** "usable" (future), "passed" (recently — maybe a late window), "stale" (a long-dead call; never prefilled) */
  status?: "usable" | "passed" | "stale";
  evidence?: string;
  /** multiple */
  candidates?: Array<{ isoDate: string; timeOfDay: string | null; evidence: string }>;
}

export interface ExtractedOpportunity {
  url: string;
  title: string | null;
  organization: string | null;
  description: string | null;
  /** Best-effort guess from keywords; the form always lets the user change it. */
  type: OpportunityType | null;
  /** Deadline found on the page, with the sentence it came from. Undefined = none found. */
  deadline?: FoundDeadline;
  /** Document names the page says applicants must submit. Undefined/null = none stated. */
  materials?: string[];
}

export type ExtractResult =
  | { ok: true; data: ExtractedOpportunity }
  | { ok: false; reason: string };

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function metaContent(html: string, property: string): string | null {
  // Matches both property= (OpenGraph) and name= (plain meta), attribute order
  // independent — real pages put content= on either side.
  const pattern = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]*>`,
    "i",
  );
  const tag = html.match(pattern)?.[0];
  if (!tag) return null;
  const content = tag.match(/content=["']([^"']*)["']/i)?.[1];
  return content ? decodeEntities(content) : null;
}

/** Keyword guess at the opportunity type. Never confident — just a head start. */
export function guessType(text: string): OpportunityType | null {
  const t = text.toLowerCase();
  // Every keyword allows an optional plural: real page titles say "Scholarships"
  // far more often than "Scholarship" ("Scholarships | Chevening"), and a
  // singular-only \b...\b misses exactly the pages we most want to recognise.
  //
  // Order matters: "research competition" should not be caught by "competition"
  // alone, and "scholarship" often co-occurs with "fellowship" in prose.
  if (/\bhackathons?\b/.test(t)) return OpportunityType.HACKATHON;
  if (/\baccelerat|incubat/.test(t)) return OpportunityType.ACCELERATOR;
  if (/\bexchange (programmes?|programs?)\b|\bstudy abroad\b/.test(t)) {
    return OpportunityType.EXCHANGE_PROGRAM;
  }
  if (/\binternships?\b|\binterns?\b/.test(t)) return OpportunityType.INTERNSHIP;
  if (/\bscholarships?\b|\bbursar(y|ies)\b/.test(t)) {
    return OpportunityType.SCHOLARSHIP;
  }
  if (/\bfellowships?\b|\bfellows?\b/.test(t)) return OpportunityType.FELLOWSHIP;
  if (/\bgrants?\b|\bfunding calls?\b/.test(t)) return OpportunityType.GRANT;
  if (/\bresearch (competitions?|challenges?)\b|\bcall for papers\b/.test(t)) {
    return OpportunityType.RESEARCH_COMPETITION;
  }
  return null;
}

/**
 * Pure HTML → fields. Separated from fetching so it unit-tests without network.
 * Prefers OpenGraph (authored for machines) over <title> (authored for tabs and
 * usually carries site-name boilerplate).
 */
export function parseOpportunityHtml(
  html: string,
  url: string,
  now: Date = new Date(),
): ExtractedOpportunity {
  const ogTitle = metaContent(html, "og:title");
  const rawTitle = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const docTitle = rawTitle ? decodeEntities(rawTitle.replace(/\s+/g, " ")) : null;

  const title = ogTitle || docTitle || null;
  const description =
    metaContent(html, "og:description") || metaContent(html, "description");

  let organization = metaContent(html, "og:site_name");
  if (!organization) {
    // Fall back to the registrable-ish host: "www.chevening.org" → "chevening".
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      const label = host.split(".")[0];
      organization = label ? label[0].toUpperCase() + label.slice(1) : null;
    } catch {
      organization = null;
    }
  }

  const text = htmlToText(html);
  const deadline = toFoundDeadline(extractDeadlineFromText(text, { now }));
  const materials = extractMaterialsFromText(text);

  return {
    url,
    title,
    organization,
    description,
    type: guessType([title, description].filter(Boolean).join(" ")),
    ...(deadline ? { deadline } : {}),
    ...(materials.length ? { materials } : {}),
  };
}

function toFoundDeadline(d: DeadlineExtraction): FoundDeadline | undefined {
  if (d.kind === "none") return undefined;
  if (d.kind === "single") {
    return {
      kind: "single",
      isoDate: d.candidate.isoDate,
      timeOfDay: d.candidate.timeOfDay,
      status: d.status,
      evidence: d.candidate.evidence,
    };
  }
  return {
    kind: "multiple",
    candidates: d.candidates.map((c) => ({
      isoDate: c.isoDate,
      timeOfDay: c.timeOfDay,
      evidence: c.evidence,
    })),
  };
}

/**
 * Optional second pass: when an OpenAI-compatible endpoint is configured
 * (EXTRACTION_LLM_* env), let a model propose fields over the SAME
 * already-fetched text — then keep only what survives evidence anchoring
 * (lib/llm-extract.ts). Deterministic heuristics win on conflict; the model
 * can only add what they missed. Never blocks the response on failure.
 */
async function enrichWithLlm(data: ExtractedOpportunity, text: string): Promise<ExtractedOpportunity> {
  const cfg = llmConfigFromEnv(process.env as Record<string, string | undefined>);
  if (!cfg) return data;
  if (data.deadline && data.materials?.length) return data; // nothing left to add

  const res = await llmExtract(text, data.url, cfg);
  if (!res.ok) return data;
  const anchored = anchorLlmResult(res.raw, text, new Date());

  const out: ExtractedOpportunity = { ...data };
  if (!out.deadline && anchored.deadline.kind !== "none") {
    out.deadline = toFoundDeadline(anchored.deadline);
  }
  if (anchored.materials.length) {
    const merged = new Set([...(out.materials ?? []), ...anchored.materials]);
    out.materials = [...merged];
  }
  return out;
}

/** Fetches and parses. Never throws — failures come back as { ok: false }. */
export async function extractFromUrl(raw: string): Promise<ExtractResult> {
  const check = await checkUrlSafe(raw);
  if (!check.ok) return { ok: false, reason: check.reason };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(check.url, {
      signal: controller.signal,
      // Redirects are followed by fetch, but a redirect to a private address
      // would bypass the pre-flight check, so we re-validate the final URL.
      headers: {
        // Some sites serve a stub to unknown agents; be honest about who we are.
        "user-agent": "AppliqBot/1.0 (+https://appliq.app)",
        accept: "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) {
      return { ok: false, reason: `That page returned ${res.status}.` };
    }

    if (res.url && res.url !== check.url.href) {
      const after = await checkUrlSafe(res.url);
      if (!after.ok) return { ok: false, reason: after.reason };
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("html")) {
      return { ok: false, reason: "That link isn't a web page we can read." };
    }

    const html = await readCapped(res, MAX_BYTES);
    const data = parseOpportunityHtml(html, res.url || check.url.href);
    return { ok: true, data: await enrichWithLlm(data, htmlToText(html)) };
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      reason: aborted ? "That page took too long to respond." : "We couldn't reach that link.",
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Reads at most `max` bytes, so a huge or endless body can't exhaust memory. */
async function readCapped(res: Response, max: number): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  await reader.cancel().catch(() => {});

  const buf = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    buf.set(c.subarray(0, Math.min(c.length, max - offset)), offset);
    offset += c.length;
    if (offset >= max) break;
  }
  return new TextDecoder("utf-8").decode(buf);
}
