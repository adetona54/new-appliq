# Pillar 6 — "Add by Link": extraction strategy spike

**Status: CLOSED — decided 2026-08-16.** Measured and settled in `docs/spike/results.md` (44-page corpus + harness + numbers). Summary: generic heuristics over static text won (100% exact, 0% wrong-but-confident); per-programme rules measured at zero marginal value and were not built; the anchored-LLM leg is implemented but disabled by default; the coverage ceiling is a fetching problem (JS-rendered pages), not a parsing one. The "user always confirms" rule below now holds in code as well.
**Raised by:** CLAUDE.md §9.6 ("rules-based per known program, an LLM-based extractor, or a hybrid? Needs a real technical spike").
**Written:** during the Pillar 5 + 6 session. Nothing in this document has been decided.

---

## What already shipped (and why it doesn't settle the question)

A first slice is merged: paste a URL → the server fetches the page → generic,
standards-based metadata (`og:title`, `og:site_name`, `og:description`,
`<title>`) is read back and shown for the user to confirm.

That slice deliberately **does not attempt deadline or required-document
extraction**, which is the part the open question is actually about. It only
implements the substrate every candidate strategy needs anyway — fetch, parse,
confirm — so it commits us to nothing.

It also establishes one product rule worth keeping regardless of which strategy
wins: **the user always confirms; nothing is auto-created.** A wrong deadline
silently written into a student's tracker is worse than no deadline at all,
because the entire product promise is that the deadline in Appliq is the one
they can trust.

---

## The actual problem

Deadlines and requirements on real programme pages are unstructured prose:

> "Applications close at 12:00 midday UK time on 5 November 2026."
> "The deadline for the 2027 intake will be announced in September."
> "Round 1 closes 3 March; Round 2 closes 14 June."

Getting `deadline: Date` out of that is the hard part. Note the third example:
one page, two deadlines, and the right answer depends on which round the student
is applying to — the page alone doesn't determine it.

---

## Options

### A. Rules-based, per known programme

Hand-written extractors for a shortlist (Chevening, Mastercard Foundation
Scholars, Rhodes, DAAD, Commonwealth, MEST, YC).

- **For:** near-perfect on covered programmes; fast; free; fully testable;
  no per-request cost on a mobile-first product with thin margins.
- **Against:** zero coverage outside the list; every page redesign silently
  breaks an extractor, and it breaks *quietly* — the failure mode is a stale
  deadline, not an error. Needs monitoring we don't have.

### B. LLM-based extractor

Send the page text to a model, ask for structured `{deadline, materials[]}`.

- **For:** works on the long tail — the small national scholarship a student in
  Kumasi found on a university noticeboard, which is exactly the case Appliq's
  positioning cares about. Handles prose dates well. Populates the checklist,
  which is the wedge (§1) and worth more than the deadline alone.
- **Against:** per-request cost and latency; needs a confidence signal or it
  will confidently return a wrong date; hallucinated deadlines are the single
  worst failure this product can have. Adds a provider dependency the stack
  (§5) doesn't currently have.

### C. Hybrid

Rules for the known shortlist; model as fallback for everything else.

- **For:** accuracy where volume is concentrated, coverage everywhere else.
- **Against:** two code paths, two failure modes, and the most work.

---

## What a real spike should measure

Do not decide from this document. Build a corpus and measure:

1. **Assemble ~40 real programme pages** across the target markets (Nigeria,
   Ghana, Kenya + the pan-African set in §1), with deadlines hand-labelled.
   Include the awkward ones: multi-round, "to be announced", timezone-qualified,
   and PDF-only.
2. **Measure per option:** deadline exact-match rate, *wrong-but-confident* rate
   (the number that actually matters), requirement-list precision/recall,
   p50/p95 latency, cost per extraction.
3. **Decide against a threshold agreed in advance.** Suggested starting point:
   ship nothing whose wrong-but-confident rate exceeds ~2%, since above that the
   feature actively erodes trust in every other deadline in the app.

Open sub-questions the spike should also answer:

- **PDF pages.** A meaningful share of African university scholarship notices
  are PDFs. Neither option handles those as specified.
- **Auth-walled pages.** Some portals require a login; extraction can't reach them.
- **Re-checking.** Deadlines move. Does "add by link" store the source URL and
  re-check later? That's arguably more valuable than the initial extraction, and
  it changes the data model (a `sourceUrl` column, currently not modelled per §6b).

---

## Recommendation on sequencing (not on the choice)

Whatever wins, `lib/link-extract.ts` should keep its current shape: a pure
`parseOpportunityHtml()` beside an I/O `extractFromUrl()`. A model-based
extractor slots in as an additional step over the same fetched HTML without
disturbing the fetch, the SSRF guard, or the confirm-before-write rule.

**Note on the SSRF guard** (`lib/link-safety.ts`): fetching user-supplied URLs
server-side is a request-forgery primitive. The guard resolves DNS and rejects
private, loopback, link-local and cloud-metadata addresses, and re-validates
after redirects. Any future extractor must keep going through it — including
a model-based one, which must never be handed a URL the guard hasn't cleared.
