// Pillar 6 spike — generic heuristic deadline extraction from page text.
//
// Pure module: (text, now) → candidates. No I/O, no DOM, fully unit-testable.
// The design goal is NOT to catch every deadline — it is to NEVER return a
// confidently-wrong one. The corpus (docs/spike/corpus) shows real pages are
// full of trap dates (openings, entry dates, decision dates, news, stale
// calls), so the discipline below is the whole game:
//
//   1. Only sentences that TALK ABOUT CLOSING (deadline/close/apply by/…) can
//      yield dates — an "opening" sentence never can.
//   2. Within a qualifying sentence, a date is kept only if the keyword nearest
//      it binds it to the close. "Applications Open: 19th May … Close: 20th
//      July" must yield July, and "decision by August 28" must yield nothing.
//   3. A date found is classified against `now`: usable, just-passed, or stale
//      (long past → refuse; returning it is the worst failure this product has).
//   4. Several distinct closing dates on one page ⇒ "multiple" — rounds or
//      per-institution tables; the student chooses. No guessing.

export interface DeadlineCandidate {
  /** Local calendar date of the deadline, yyyy-mm-dd. */
  isoDate: string;
  /** Wall-clock qualifier if the page gives one, verbatim-ish: "23:59 GMT+2", "8pm PT". */
  timeOfDay: string | null;
  /** The sentence the date was read from — shown to the user for confirmation. */
  evidence: string;
  /** True when the year was not printed on the page and had to be inferred. */
  yearInferred?: boolean;
}

export type DeadlineStatus = "usable" | "passed" | "stale";

export type DeadlineExtraction =
  | { kind: "none" }
  | { kind: "single"; candidate: DeadlineCandidate; status: DeadlineStatus }
  | { kind: "multiple"; candidates: DeadlineCandidate[] };

// A date this far in the past is treated as a stale call, not a deadline the
// student can still act on. Generous on purpose: "apply on-time was July 27,
// late applications still accepted" (the YC shape) must survive as `passed`,
// while a 2018 CLOSING DATE surfaced on an AU page must be refused.
export const STALE_AFTER_DAYS = 120;

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

const MONTH_RE = MONTHS.join("|");

// Ordinals arrive mangled by real-world mark-up ("10 th ,", "15 th 2026") —
// tolerate any spacing around the suffix.
const NUM = String.raw`\d{1,2}\s*(?:st|nd|rd|th)?`;

const DATE_PATTERNS: Array<{ re: string; order: "dmy" | "mdy" }> = [
  // 26th June 2026 · 20th July, 2026 · 14 April 2027 · "31 st | July 2026"
  { re: String.raw`\b(${NUM})\s*(?:of\s+)?(${MONTH_RE})\s*,?\s*(\d{4})?\b`, order: "dmy" },
  // April 10, 2026 · April 10 th , 2026 · July 27 [implicit year]
  { re: String.raw`\b(${MONTH_RE})\s+(${NUM})\s*,?\s*(\d{4})?\b`, order: "mdy" },
];

// d/m/y and m/d/y — only accepted when day>12 makes the order unambiguous.
const NUMERIC_RE = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/;

const TIME_RE =
  /\b(?:\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*(?:gmt|utc|bst|wat|cat|eat|sast|cet)?\s*[+-]?\d{0,2}|\d{1,2}\s*(?:am|pm)\s*[A-Z]{2,4}|midday|noon|midnight)\b/i;

// A sentence can yield a closing date only if it says something is closing.
// "open/opening/opens" alone never qualifies — that kills the Swiss, KEF-walk
// and news-date traps without special-casing them.
const CLOSING_RE =
  /(deadline|clos(e|es|ed|ing)|last date|final date|apply by|applications? (?:are )?(?:due|must be received|must be submitted)|submi(t|tted|ssions?) (?:by|on or before|before)|on or before|no later than)/i;

// "… opening date for applications is X to Y" — a window; the END is the close.
const WINDOW_RE =
  /(opening|open)[^.]{0,80}?applications?[^.]{0,80}?\b(?:is|are|from)?\b[^.]{0,40}?\bto\b/i;

// Words that bind a following date to something that is NOT the application
// deadline: decisions, entry dates, openings, cohort starts, publications.
// Deliberately excludes "round" — "Round 1 closes 3 March" IS a deadline.
const TRAP_RE =
  /\b(decision|decisions|hear back|notified|notification|results?|shortlist|interviews?|entry|entries|intake|commenc\w*|begin\w*|starts?|opening|opens|opened|open|announce[ds]?|published|publish|release[ds]?|revealed?|cohort|class of)\b/i;

interface DatedMatch {
  candidate: DeadlineCandidate;
  /** Index of the date's first character in the sentence. */
  at: number;
  demoted: boolean;
}

export interface ExtractContext {
  now: Date;
}

export function extractDeadlineFromText(text: string, ctx: ExtractContext): DeadlineExtraction {
  const sentences = splitSentences(text);
  const kept: DatedMatch[] = [];

  for (const sentence of sentences) {
    if (!DATEY_RE.test(sentence)) continue; // cheap pre-filter

    const closing = CLOSING_RE.test(sentence);
    const window = WINDOW_RE.test(sentence);
    if (!closing && !window) continue;

    const dated = findDatedMatches(sentence, ctx);
    // In a window sentence the range END is the close: keep only the last date.
    const inScope = window && !closing ? dated.slice(-1) : dated;
    kept.push(...inScope);
  }

  const survivors = kept.filter((d) => !d.demoted);

  // Strict pass found nothing closing-bound. Before giving up: per-institution
  // notice tables state "OPENING | CLOSING" as bare header cells, so the dates
  // land in sentences without any closing verb. If the text contains a closing
  // marker AND three or more distinct dates, report them all as `multiple`
  // rather than guessing — the PWASI shape.
  if (survivors.length === 0) {
    if (/\bclosing\b/i.test(text)) {
      const all = collectAllDates(sentences, ctx);
      const distinct = dedupeByDate(all.map((d) => d.candidate));
      if (distinct.length >= 3) return { kind: "multiple", candidates: distinct.slice(0, 6) };
    }
    return { kind: "none" };
  }

  const distinct = dedupeByDate(survivors.map((d) => d.candidate));
  if (distinct.length >= 2) {
    return { kind: "multiple", candidates: distinct.slice(0, 6) };
  }

  const candidate = distinct[0];
  return { kind: "single", candidate, status: classify(candidate.isoDate, ctx.now) };
}

/** Classify a found date relative to `now`. */
export function classify(isoDate: string, now: Date): DeadlineStatus {
  const d = new Date(isoDate + "T00:00:00Z");
  const days = (d.getTime() - now.getTime()) / 86_400_000;
  if (days >= 0) return "usable";
  if (days >= -STALE_AFTER_DAYS) return "passed";
  return "stale";
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

// Vocabulary aligned with lib/material-templates.ts (the canonical starter
// sets). Order = specificity; the first pattern that fires for a phrase wins.
const MATERIAL_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: "Personal statement", re: /personal statement|statement of purpose|motivation letter/i },
  { label: "Academic transcripts", re: /academic transcript|transcript of records|academic certificates and transcripts|transcripts\b/i },
  { label: "Academic certificates", re: /academic certificate|degree certificate|diploma/i },
  { label: "Recommendation letters", re: /recommendation letter|reference letter|letter of recommendation|referee/i },
  { label: "CV", re: /curriculum vitae|\bcv\b|résumé|\bresume\b/i },
  { label: "Passport", re: /passport/i },
  { label: "Proof of citizenship", re: /proof of citizenship|national id|birth certificate/i },
  { label: "Admission letter", re: /admission letter|offer letter|letter of admission/i },
  { label: "Photograph", re: /passport[- ]?(size )?photograph/i },
  { label: "English proficiency", re: /ielts|toefl|english (?:language )?proficien|duolingo english/i },
  { label: "Research proposal", re: /research proposal|study plan/i },
  { label: "Medical records", re: /medical (record|report|certificate|form)/i },
];

/**
 * Scans page text for stated required documents. Deliberately conservative:
 * only phrases that name a document artefact count ("must submit", "required
 * documents", bullet lists). A page that merely mentions passports in an FAQ
 * ("do I need one?") is not stating a requirement — see the Mandela Rhodes FAQ.
 */
export function extractMaterialsFromText(text: string): string[] {
  const found = new Map<string, string>();
  // Notice pages state the requirement once, then bullet the items ("Applicants
  // must also submit: …" followed by short item sentences). Once a requirement
  // statement is seen, short follow-on sentences count as list items too.
  let inList = false;
  for (const s of splitSentences(text)) {
    const requirementish =
      /(must (?:also )?(?:submit|provide|upload|include|present)|required documents?|documents? (?:required|needed|to submit)|application (?:documents?|requirements?)|you will need|please (?:provide|submit)|upload(?:ing)?\b|applicants must also submit)/i.test(s);
    if (requirementish) inList = true;
    else if (s.length > 120 || !inList) inList = false;
    if (!requirementish && !inList) continue;
    for (const p of MATERIAL_PATTERNS) {
      if (p.re.test(s) && !found.has(p.label)) found.set(p.label, s.trim());
    }
  }
  return [...found.keys()];
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const DATEY_RE = new RegExp(
  `(${NUM}\\s*(?:of\\s+)?(${MONTH_RE})|(${MONTH_RE})\\s+${NUM}|\\d{1,2}[\\/\\-]\\d{1,2}[\\/\\-]\\d{2,4})`,
  "i",
);

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?;])\s+(?=[A-Z0-9"“(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 15 && s.length <= 500);
}

function findDatedMatches(sentence: string, ctx: ExtractContext): DatedMatch[] {
  const out: DatedMatch[] = [];
  const timeOfDay = sentence.match(TIME_RE)?.[0]?.trim() ?? null;

  const push = (m: { isoDate: string; at: number; yearInferred: boolean }) => {
    out.push({
      candidate: { isoDate: m.isoDate, timeOfDay, evidence: sentence, yearInferred: m.yearInferred },
      at: m.at,
      demoted: false,
    });
  };

  for (const { re, order } of DATE_PATTERNS) {
    for (const m of sentence.matchAll(new RegExp(re, "gi"))) {
      const iso = buildIso(m, order, ctx.now);
      if (iso) push({ isoDate: iso.iso, at: m.index ?? 0, yearInferred: iso.yearInferred });
    }
  }

  const num = sentence.match(NUMERIC_RE);
  if (num && num.index !== undefined) {
    const a = Number(num[1]);
    const b = Number(num[2]);
    let year = Number(num[3]);
    if (year < 100) year += 2000;
    // Only when day>12 is the order provable; otherwise skip rather than guess
    // between 05/06 and 06/05 — a wrong confident date is the worst outcome.
    if (a > 12 && a <= 31 && b >= 1 && b <= 12) push({ isoDate: toIso(year, b, a), at: num.index, yearInferred: false });
    else if (b > 12 && b <= 31 && a >= 1 && a <= 12) push({ isoDate: toIso(year, a, b), at: num.index, yearInferred: false });
  }

  // Demote dates bound to a trap word ("decision by August 28", "Close: … Open:
  // 19th May" ordering handled by nearest-keyword below).
  for (const d of out) {
    const before = sentence.slice(Math.max(0, d.at - 60), d.at);
    const closingHit = lastMatch(before, CLOSING_RE);
    const trapHit = lastMatch(before, TRAP_RE);
    // Nearest preceding keyword wins. A trap word closer than any closing word
    // means the date belongs to the trap, not to the deadline.
    if (trapHit && (!closingHit || trapHit.index > closingHit.index)) d.demoted = true;
  }

  return out;
}

function collectAllDates(sentences: string[], ctx: ExtractContext): DatedMatch[] {
  const out: DatedMatch[] = [];
  for (const s of sentences) {
    if (!DATEY_RE.test(s)) continue;
    out.push(...findDatedMatches(s, ctx).filter((d) => !d.demoted));
  }
  return out;
}

function lastMatch(s: string, re: RegExp): RegExpExecArray | null {
  const global = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  let last: RegExpExecArray | null = null;
  for (const m of s.matchAll(global)) last = m as RegExpExecArray;
  return last;
}

function buildIso(m: RegExpExecArray, order: "dmy" | "mdy", now: Date): { iso: string; yearInferred: boolean } | null {
  let dayStr: string, monthStr: string, yearStr: string | undefined;
  if (order === "dmy") {
    dayStr = m[1]; monthStr = m[2]; yearStr = m[3];
  } else {
    monthStr = m[1]; dayStr = m[2]; yearStr = m[3];
  }
  const day = Number(dayStr.replace(/\D/g, ""));
  const monthIdx = MONTHS.findIndex((mo) => mo === monthStr.toLowerCase());
  if (monthIdx < 0 || day < 1 || day > 31) return null;

  let year: number;
  let yearInferred = false;
  if (yearStr) {
    year = Number(yearStr);
  } else {
    year = inferYear(monthIdx + 1, day, now);
    yearInferred = true;
  }
  if (year < 100) year += 2000;
  if (year < 1990 || year > now.getUTCFullYear() + 5) return null;
  return { iso: toIso(year, monthIdx + 1, day), yearInferred };
}

/** For "July 27" (no year): pick the year putting the date nearest to now. */
function inferYear(month: number, day: number, now: Date): number {
  const y = now.getUTCFullYear();
  const opts = [y - 1, y, y + 1].map((year) => ({
    year,
    dist: Math.abs(new Date(toIso(year, month, day) + "T00:00:00Z").getTime() - now.getTime()),
  }));
  opts.sort((a, b) => a.dist - b.dist);
  return opts[0].year;
}

function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function dedupeByDate(list: DeadlineCandidate[]): DeadlineCandidate[] {
  const byDate = new Map<string, DeadlineCandidate>();
  for (const c of list) if (!byDate.has(c.isoDate)) byDate.set(c.isoDate, c);
  // A page restating the same deadline across cycles ("The deadline is 14
  // April" beside "close … 14 April 2027") must not read as two rounds: when
  // month and day collide, a printed year beats an inferred one.
  const out: DeadlineCandidate[] = [];
  for (const c of byDate.values()) {
    const md = c.isoDate.slice(5);
    const clash = out.find((o) => o.isoDate.slice(5) === md);
    if (!clash) {
      out.push(c);
    } else if (clash.yearInferred && !c.yearInferred) {
      out[out.indexOf(clash)] = c;
    }
  }
  return out;
}
