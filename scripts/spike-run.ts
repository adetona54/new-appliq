// Pillar 6 spike — measurement harness.
//
// Runs each extraction strategy over the frozen corpus (docs/spike/corpus)
// against the hand-labels in labels.json and reports, per strategy:
//
//   - deadline exact-match rate        (over pages with a single known deadline)
//   - WRONG-BUT-CONFIDENT rate         (the number that actually matters:
//                                        a deadline returned as usable where
//                                        none exists / the wrong one / a stale
//                                        one presented as usable / a single
//                                        guess where several apply)
//   - correct no-answer rate           (pages with no deadline where the
//                                        strategy correctly said nothing — the
//                                        majority class in the real wild)
//   - materials precision/recall       (over pages with hand-labelled materials)
//   - p50/p95 latency
//
// Usage: npx tsx scripts/spike-run.ts [--json]
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { htmlToText } from "../lib/html-text";
import {
  extractDeadlineFromText,
  extractMaterialsFromText,
  type DeadlineExtraction,
} from "../lib/deadline-heuristics";

const ROOT = join(import.meta.dirname, "..", "docs", "spike", "corpus");
const LABELLED_AT = new Date("2026-08-16T12:00:00Z"); // corpus fetch date

interface Label {
  url: string;
  kind: string;
  expectedDeadline?: string | null;
  materials?: string[] | null;
  notes?: string;
}

interface Strategy {
  name: string;
  run: (html: string, url: string) => DeadlineExtraction;
  materials: (html: string, url: string) => string[];
}

const strategies: Strategy[] = [
  {
    name: "heuristic",
    run: (html) => extractDeadlineFromText(htmlToText(html), { now: LABELLED_AT }),
    materials: (html) => extractMaterialsFromText(htmlToText(html)),
  },
];

// --- scoring -----------------------------------------------------------------

type Outcome = "exact" | "wrongConfident" | "missed" | "correctNone" | "correctMultiple" | "correctStaleRefusal";

function score(label: Label, got: DeadlineExtraction): Outcome {
  const usable = got.kind === "single" && got.status !== "stale";

  switch (label.kind) {
    case "deadlineKnown": {
      if (got.kind !== "single") return "missed"; // none/multiple where one right answer exists
      if (got.candidate.isoDate === label.expectedDeadline) {
        return got.status === "stale" ? "wrongConfident" : "exact"; // past-but-recent is still the right date
      }
      return "wrongConfident";
    }
    case "multiDeadline":
      if (got.kind === "multiple") return "correctMultiple";
      if (usable) return "wrongConfident"; // a single confident pick among many is misleading
      return "missed";
    case "staleDeadline":
      if (got.kind === "single" && got.status === "stale") return "correctStaleRefusal";
      if (usable) return "wrongConfident";
      return "correctNone"; // a plain no-answer is safe, if less helpful
    default:
      // noDeadlineOnPage, noSingleDeadline, pdfOnly, botBlocked, jsShell, authWalled
      if (usable) return "wrongConfident"; // hallucinated a deadline
      if (got.kind === "single" && got.status === "stale") return "correctStaleRefusal";
      if (got.kind === "multiple") return "wrongConfident"; // dates invented from nothing
      return "correctNone";
  }
}

function pct(n: number, d: number): string {
  return d === 0 ? "—" : `${Math.round((n / d) * 100)}%`;
}

// --- main ----------------------------------------------------------------------

interface Row {
  slug: string;
  kind: string;
  strategy: string;
  outcome: Outcome;
  got: string;
}

const rows: Row[] = [];
const timings: Record<string, number[]> = {};

const labels = JSON.parse(readFileSync(join(ROOT, "labels.json"), "utf8")) as Record<string, Label>;
const files = readdirSync(join(ROOT, "pages"));

for (const strategy of strategies) timings[strategy.name] = [];

const materialsGold: Array<{ slug: string; expected: string[]; got: string[] }> = [];

for (const [slug, label] of Object.entries(labels)) {
  if (slug.startsWith("$")) continue; // $comment metadata key
  const file = files.find((f) => f.startsWith(slug + "."));
  if (!file) {
    console.warn(`! no page file for label ${slug}`);
    continue;
  }
  const html = readFileSync(join(ROOT, "pages", file), "utf8");

  for (const strategy of strategies) {
    const t0 = performance.now();
    const got = strategy.run(html, label.url);
    timings[strategy.name].push(performance.now() - t0);

    const gotStr =
      got.kind === "none"
        ? "none"
        : got.kind === "multiple"
          ? `multiple(${got.candidates.map((c) => c.isoDate).join(", ")})`
          : `${got.candidate.isoDate} [${got.status}]`;

    rows.push({ slug, kind: label.kind, strategy: strategy.name, outcome: score(label, got), got: gotStr });
  }

  // materials scored once per strategy is overkill for one strategy; kept
  // per-strategy-shaped for when the LLM leg is measurable.
  for (const strategy of strategies) {
    if (label.materials && label.materials.length) {
      materialsGold.push({
        slug: `${slug} (${strategy.name})`,
        expected: label.materials,
        got: strategy.materials(html, label.url),
      });
    }
  }
}

const report: Record<string, any> = {};
for (const strategy of strategies) {
  const sRows = rows.filter((r) => r.strategy === strategy.name);
  const total = sRows.length;
  const count = (o: Outcome) => sRows.filter((r) => r.outcome === o).length;
  const singleKnown = sRows.filter((r) => r.kind === "deadlineKnown");
  const ts = timings[strategy.name].sort((a, b) => a - b);
  const p = (q: number) => Math.round(ts[Math.min(ts.length - 1, Math.floor(ts.length * q))] * 10) / 10;

  report[strategy.name] = {
    total,
    exact: count("exact"),
    exactRate: pct(count("exact"), singleKnown.length),
    wrongConfident: count("wrongConfident"),
    wrongConfidentRate: pct(count("wrongConfident"), total),
    correctNone: count("correctNone"),
    correctMultiple: count("correctMultiple"),
    correctStaleRefusal: count("correctStaleRefusal"),
    missed: count("missed"),
    p50ms: p(0.5),
    p95ms: p(0.95),
    failures: sRows.filter((r) => r.outcome === "wrongConfident" || r.outcome === "missed"),
  };
}

// materials P/R
let matHits = 0, matExpected = 0, matGot = 0;
for (const m of materialsGold) {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").trim();
  const exp = m.expected.map(norm);
  const got = m.got.map(norm);
  matExpected += exp.length;
  matGot += got.length;
  matHits += got.filter((g) => exp.some((e) => e.includes(g) || g.includes(e))).length;
}
const materialsPr =
  matGot === 0 ? null : { precision: +(matHits / matGot).toFixed(2), recall: +(matHits / matExpected).toFixed(2) };

const out = {
  labelledAt: LABELLED_AT.toISOString(),
  corpusSize: Object.keys(labels).length,
  kindDistribution: Object.entries(labels).reduce<Record<string, number>>((acc, [slug, l]) => {
    if (slug.startsWith("$")) return acc;
    acc[l.kind] = (acc[l.kind] ?? 0) + 1;
    return acc;
  }, {}),
  strategies: report,
  materials: materialsPr,
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(out, null, 2));
} else {
  console.log(`Corpus: ${out.corpusSize} pages, labelled ${out.labelledAt.slice(0, 10)}`);
  console.log("Kinds:", JSON.stringify(out.kindDistribution));
  for (const [name, r] of Object.entries(report)) {
    const rr = r as any;
    console.log(`\n[${name}]`);
    console.log(`  exact-match (of ${rr.total} pages, single-known subset): ${rr.exact} → ${rr.exactRate}`);
    console.log(`  WRONG-BUT-CONFIDENT: ${rr.wrongConfident} → ${rr.wrongConfidentRate}`);
    console.log(`  correct none / multiple / stale-refusal: ${rr.correctNone} / ${rr.correctMultiple} / ${rr.correctStaleRefusal}`);
    console.log(`  missed: ${rr.missed}`);
    console.log(`  latency p50/p95: ${rr.p50ms}ms / ${rr.p95ms}ms`);
    if (rr.failures.length) {
      console.log(`  failures:`);
      for (const f of rr.failures) console.log(`    ${f.outcome.padEnd(15)} ${f.slug} (${f.kind}) → ${f.got}`);
    }
  }
  console.log(`\nmaterials P/R:`, materialsPr ? JSON.stringify(materialsPr) : "n/a");
}

// also drop machine-readable results next to the labels for the write-up
import { writeFileSync as _w } from "node:fs";
_w(join(ROOT, "..", "results.json"), JSON.stringify({ ...out, rows }, null, 2));
