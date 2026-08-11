import { OpportunityType } from "@prisma/client";
import { checkUrlSafe } from "@/lib/link-safety";

// Pillar 6 (Add by Link) — FIRST SLICE ONLY.
//
// CLAUDE.md §9.6 lists the extraction strategy (rules-based per programme vs
// LLM-based vs hybrid) as an open question needing a technical spike, and §9
// says not to resolve those in code. So this deliberately implements only the
// part every candidate strategy needs anyway:
//
//   fetch the page → read generic, standards-based metadata → prefill the form
//
// It reads <title>, OpenGraph and JSON-LD — no per-programme rules, no model
// call. Deadline and required-materials extraction, which is what the open
// question is actually about, is NOT attempted here. See
// docs/decisions/pillar-6-add-by-link-spike.md.
//
// The user always confirms before anything is saved. That is a product
// decision, not a limitation of this slice: whichever extractor wins, a
// wrong auto-created deadline is worse than no deadline.

const FETCH_TIMEOUT_MS = 8000;
// Enough for a <head>; guards against being handed a multi-GB response.
const MAX_BYTES = 512 * 1024;

export interface ExtractedOpportunity {
  url: string;
  title: string | null;
  organization: string | null;
  description: string | null;
  /** Best-effort guess from keywords; the form always lets the user change it. */
  type: OpportunityType | null;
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

  return {
    url,
    title,
    organization,
    description,
    type: guessType([title, description].filter(Boolean).join(" ")),
  };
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
    return { ok: true, data: parseOpportunityHtml(html, res.url || check.url.href) };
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
