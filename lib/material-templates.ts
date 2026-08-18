// Type-only, deliberately: kindForLabel() runs in the browser (the add-document
// form auto-detects letters as you type), and a value import of @prisma/client
// would drag the server-only client into that bundle. Same discipline as
// lib/completion.
import type { OpportunityType } from "@prisma/client";
import type { MaterialKindValue } from "@/lib/recommenders";

// Starter document sets per opportunity type, offered during onboarding so a
// new user's first checklist is populated in one tap instead of typed from
// scratch on a phone (CLAUDE.md §3: Amina is mobile-first and time-poor).
//
// Deliberately specific, never generic (CLAUDE.md §4): these are the documents
// these programmes actually ask for. Do not replace them with "Document A".
// They are only a starting point — every item is editable and removable, and
// the user can add their own, so a wrong guess here costs one tap.

export type MaterialTemplate = {
  label: string;
  /** Pre-ticked in the onboarding picker — the near-universal ones. */
  common?: boolean;
  /**
   * Marks the items somebody else has to write. Set here rather than inferred
   * at render so the checklist knows a letter is a letter from the moment it's
   * created, and lib/recommenders can start tracking who's been asked.
   */
  kind?: MaterialKindValue;
};

const SCHOLARSHIP: MaterialTemplate[] = [
  { label: "Personal statement", common: true },
  { label: "Academic transcript", common: true },
  { label: "Recommendation letter", common: true, kind: "RECOMMENDATION" },
  { label: "CV / résumé", common: true },
  { label: "Proof of citizenship" },
  { label: "Passport photograph" },
  { label: "Proof of admission" },
];

const FELLOWSHIP: MaterialTemplate[] = [
  { label: "Personal statement", common: true },
  { label: "Research proposal", common: true },
  { label: "CV / résumé", common: true },
  { label: "Recommendation letter — academic", common: true, kind: "RECOMMENDATION" },
  { label: "Recommendation letter — professional", kind: "RECOMMENDATION" },
  { label: "Academic transcript" },
];

const INTERNSHIP: MaterialTemplate[] = [
  { label: "CV / résumé", common: true },
  { label: "Cover letter", common: true },
  { label: "Academic transcript" },
  { label: "Portfolio / work samples" },
  { label: "Referee contacts", kind: "RECOMMENDATION" },
];

const ACCELERATOR: MaterialTemplate[] = [
  { label: "Pitch deck", common: true },
  { label: "Founder bios", common: true },
  { label: "Traction summary", common: true },
  { label: "Demo video" },
  { label: "Cap table" },
];

const GRANT: MaterialTemplate[] = [
  { label: "Project proposal", common: true },
  { label: "Budget breakdown", common: true },
  { label: "CV / résumé", common: true },
  { label: "Institutional support letter", kind: "RECOMMENDATION" },
  { label: "Ethics approval" },
];

const HACKATHON: MaterialTemplate[] = [
  { label: "Team roster", common: true },
  { label: "Project idea summary", common: true },
  { label: "GitHub repository" },
];

const RESEARCH_COMPETITION: MaterialTemplate[] = [
  { label: "Abstract", common: true },
  { label: "Full paper", common: true },
  { label: "Supervisor endorsement", common: true, kind: "RECOMMENDATION" },
  { label: "Presentation slides" },
];

const EXCHANGE_PROGRAM: MaterialTemplate[] = [
  { label: "Motivation letter", common: true },
  { label: "Academic transcript", common: true },
  { label: "Valid passport", common: true },
  { label: "Language proficiency certificate" },
  { label: "Proof of funds" },
];

const OTHER: MaterialTemplate[] = [
  { label: "Personal statement", common: true },
  { label: "CV / résumé", common: true },
  { label: "Academic transcript" },
  { label: "Recommendation letter", kind: "RECOMMENDATION" },
];

const TEMPLATES: Record<OpportunityType, MaterialTemplate[]> = {
  SCHOLARSHIP,
  FELLOWSHIP,
  INTERNSHIP,
  ACCELERATOR,
  GRANT,
  HACKATHON,
  RESEARCH_COMPETITION,
  EXCHANGE_PROGRAM,
  OTHER,
};

/** Starter documents for a type. Never empty — falls back to OTHER. */
export function templatesFor(type: OpportunityType): MaterialTemplate[] {
  return TEMPLATES[type] ?? OTHER;
}

/** The subset pre-ticked in the picker. */
export function defaultLabelsFor(type: OpportunityType): string[] {
  return templatesFor(type)
    .filter((t) => t.common)
    .map((t) => t.label);
}

// Words that mean "somebody else writes this". Checked against labels that did
// not come from a template — hand-typed items, and the ones Pillar 6 extracts
// from a programme page ("Two letters of recommendation", "Academic referees").
// Deliberately conservative: a false positive puts a document into the letters
// list where it doesn't belong, and the student then has to convert it back.
const LETTER_WORDS = [
  "recommendation",
  "reference letter",
  "letter of support",
  "referee",
  "endorsement",
];

const TEMPLATE_KINDS: Map<string, MaterialKindValue> = new Map(
  Object.values(TEMPLATES)
    .flat()
    .map((t) => [t.label.toLowerCase(), t.kind ?? "DOCUMENT"] as const),
);

/**
 * Best guess at whether a label describes a letter someone else writes.
 *
 * Template labels are looked up exactly — those are curated, so they win over
 * any keyword rule. Everything else falls back to the keyword scan. This is the
 * seam Pillar 6 needs: extracted requirement text arrives as free-form labels,
 * and a letter that arrives typed as a plain document never starts its clock.
 */
export function kindForLabel(label: string): MaterialKindValue {
  const normalised = label.trim().toLowerCase();
  const known = TEMPLATE_KINDS.get(normalised);
  if (known) return known;
  return LETTER_WORDS.some((w) => normalised.includes(w))
    ? "RECOMMENDATION"
    : "DOCUMENT";
}
