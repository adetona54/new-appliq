# Pillar 6 extraction spike — results & decision

**Status: decided.** This document closes the open question raised in
`docs/decisions/pillar-6-add-by-link-spike.md` (CLAUDE.md §9.6).
Corpus labelled **2026-08-16**; machine-readable results in `results.json`;
re-run any time with `npx tsx scripts/spike-run.ts`.

---

## What was measured

44 real programme pages, frozen as fetched (list in `corpus/labels.json`),
spanning the spike doc's target set — Chevening, Commonwealth, Gates Cambridge,
Rhodes, Mandela Rhodes, Mastercard Foundation, Fulbright, YC, MEST, plus the
long tail the positioning actually cares about: Ghana Scholarships Authority
notices, PTDF, KEF, Ashesi, AU, VLIR-UOS, Swiss Excellence, and evidence-only
entries for the failure classes (PDF-only, bot-blocked, JS-shell, auth-walled).

Kind distribution (the first finding, before any strategy runs):

| kind | pages | meaning |
|---|---|---|
| deadlineKnown | 5 | a single deadline is stated in static HTML |
| multiDeadline | 1 | several deadlines (per-institution table) |
| noSingleDeadline | 3 | page explicitly defers deadlines elsewhere |
| noDeadlineOnPage | 29 | **nothing statically stated** |
| staleDeadline | 1 | states a deadline 8 years past (AU, via og:description) |
| pdfOnly / botBlocked / jsShell / authWalled | 5 | unreachable or unreadable |

**Only 5/44 pages (11%) statically state a usable single deadline.** That is
the headline: the extraction-strategy question matters far less than the
fetching question. Chevening, CSC and Gates Cambridge — the flagship
shortlist — render all dates client-side; no extractor over fetched HTML
(rules or LLM) can read them. JS rendering is the real lever for coverage, and
it is a separate, later workstream.

## Results (generic heuristics, `lib/deadline-heuristics.ts`)

| metric | result | threshold (spike doc) |
|---|---|---|
| deadline exact-match | **5/5 — 100%** | — |
| **wrong-but-confident** | **0/44 — 0%** | ≤ ~2% |
| correct no-answer / multiple / stale-refusal | 37 / 1 / 1 | — |
| missed | 0 | — |
| latency p50 / p95 | 2.5ms / 19ms | — |
| materials precision / recall | 0.88 / 1.00 | — |

Every trap in the corpus was refused, not mis-read: the AU page's stale
"CLOSING DATE: 30th April 2018" (in og:description, where a naive reader would
trust it) is marked stale; KEF's fundraising-walk window, Swiss/VLIR-UOS
TBA-and-opening dates, Rhodes' entry date, YC's decision date and Mandela
Rhodes' interview rounds all yield nothing. PWASI's per-institution table
surfaces as "several deadlines — pick yours" rather than a guess.

## Options, re-scored against data

- **A. Rules per known programme — not built.** Measured marginal value over
  the generic heuristics is zero on this corpus: every page a per-programme
  rule could read, the generic heuristics already read exactly; the pages they
  could not read (Chevening/CSC/Gates) have no static text for *any* rule to
  match. All cost (silent breakage on redesigns, monitoring we don't have),
  no benefit. Recorded so nobody re-proposes it without new corpus data.
- **B. LLM extractor — implemented, not measured** (`lib/llm-extract.ts`; no
  `EXTRACTION_LLM_API_KEY` in this environment). Two design constraints make
  it safe to ship dark: the model never sees a URL (only SSRF-guard-fetched
  text) and every date it returns must be **evidence-anchored** — the quoted
  sentence must exist in the page and parse, deterministically, to the same
  ISO day — or it is discarded. On this corpus's static pages the heuristics
  already achieve 100%/0%, so the LLM's plausible upside is confined to
  prose-heavy static pages the keyword rules miss. Measure before enabling:
  same harness, same ≤2% threshold.
- **C. Hybrid — effectively what shipped**, minus the per-programme half that
  the data killed: heuristics first, anchored-LLM as an optional enrichment
  layer behind env config.

## Decision

Ship **generic heuristics + user confirmation**, with the anchored-LLM
enrichment available but disabled by default. The product rule from the
original spike doc stands unchanged and is now enforced in code as well:
nothing is auto-created; the evidence sentence is shown next to every found
deadline; stale dates are refused rather than prefilled; multi-deadline pages
ask the student to choose.

## Follow-ups (not blockers)

1. **JS rendering** is the only path to the 29-page no-answer majority.
   A future spike should measure headless-render + heuristics before any
   bigger bet; expect bot-blocking (2/44 already) to worsen with a headless UA.
2. **Re-checking stored deadlines over time** — now cheap to revisit: the
   heuristics are pure and `applicationUrl` already stores the source link.
3. **PDF notices** — one corpus entry proves the honest-failure path; a PDF
   text-extraction step could reuse the same heuristics unchanged.
4. **Corpus maintenance** — pages drift; re-fetch, re-label, re-run before
   trusting any future extractor change. Labelling guide is in
   `corpus/labels.json`'s `$comment`.
