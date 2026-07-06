// Pillar 1 completion math — the single source of truth for "how ready is this
// opportunity?". The Progress Dashboard (Pillar 5) must reuse this, not
// re-derive it, so readiness % is identical everywhere.
//
// Kept dependency-free (no @prisma/client import) so it's trivially unit-
// testable without a generated client or a database. The status strings mirror
// the Prisma `MaterialStatus` enum values exactly.

export type MaterialStatusValue = "MISSING" | "IN_PROGRESS" | "READY";

export interface CompletionInput {
  status: MaterialStatusValue;
}

export interface Completion {
  ready: number;
  inProgress: number;
  missing: number;
  total: number;
  /** Whole-number percent of materials in the READY state (0–100). */
  percent: number;
}

export function computeCompletion(materials: CompletionInput[]): Completion {
  const total = materials.length;
  const ready = materials.filter((m) => m.status === "READY").length;
  const inProgress = materials.filter((m) => m.status === "IN_PROGRESS").length;
  const missing = total - ready - inProgress;

  // An opportunity with no materials yet is 0% ready, not 100% — avoid the
  // divide-by-zero and don't flatter an empty checklist.
  const percent = total === 0 ? 0 : Math.round((ready / total) * 100);

  return { ready, inProgress, missing, total, percent };
}
