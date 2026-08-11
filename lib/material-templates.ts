import { OpportunityType } from "@prisma/client";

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
};

const SCHOLARSHIP: MaterialTemplate[] = [
  { label: "Personal statement", common: true },
  { label: "Academic transcript", common: true },
  { label: "Recommendation letter", common: true },
  { label: "CV / résumé", common: true },
  { label: "Proof of citizenship" },
  { label: "Passport photograph" },
  { label: "Proof of admission" },
];

const FELLOWSHIP: MaterialTemplate[] = [
  { label: "Personal statement", common: true },
  { label: "Research proposal", common: true },
  { label: "CV / résumé", common: true },
  { label: "Recommendation letter — academic", common: true },
  { label: "Recommendation letter — professional" },
  { label: "Academic transcript" },
];

const INTERNSHIP: MaterialTemplate[] = [
  { label: "CV / résumé", common: true },
  { label: "Cover letter", common: true },
  { label: "Academic transcript" },
  { label: "Portfolio / work samples" },
  { label: "Referee contacts" },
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
  { label: "Institutional support letter" },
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
  { label: "Supervisor endorsement", common: true },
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
  { label: "Recommendation letter" },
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
