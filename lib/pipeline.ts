// Pillar 2 pipeline grouping — the single source of truth for column order, so
// the board, counts, and any future pipeline view all agree. Dependency-free
// (no @prisma/client import) and generic over the opportunity shape, so it's
// trivially unit-testable. Stage strings mirror the Prisma `Stage` enum exactly.

export type StageValue =
  | "SAVED"
  | "APPLIED"
  | "INTERVIEW"
  | "OFFER"
  | "REJECTED";

// Left-to-right pipeline order (CLAUDE.md §2 Pillar 2). Do not reorder — the
// board renders columns in this sequence.
export const STAGE_ORDER: StageValue[] = [
  "SAVED",
  "APPLIED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
];

/**
 * Count per stage, in STAGE_ORDER, always all five (zeroes included) so the
 * funnel chart keeps a stable shape as applications move.
 */
export function countByStage<T extends { stage: StageValue }>(
  opportunities: T[],
): { stage: StageValue; count: number }[] {
  return STAGE_ORDER.map((stage) => ({
    stage,
    count: opportunities.filter((o) => o.stage === stage).length,
  }));
}

export interface StageColumn<T> {
  stage: StageValue;
  opportunities: T[];
}

/**
 * Buckets opportunities into the five stage columns, preserving STAGE_ORDER and
 * always returning all five columns (empty ones included, so the board keeps a
 * stable shape). Relative order of opportunities within a column is preserved
 * from the input.
 */
export function groupByStage<T extends { stage: StageValue }>(
  opportunities: T[],
): StageColumn<T>[] {
  return STAGE_ORDER.map((stage) => ({
    stage,
    opportunities: opportunities.filter((o) => o.stage === stage),
  }));
}
