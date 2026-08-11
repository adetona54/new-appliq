import { computeCompletion, type MaterialStatusValue } from "@/lib/completion";
import { daysUntil } from "@/lib/urgency";
import type { StageValue } from "@/lib/pipeline";

// Pillar 5 — Progress Dashboard aggregation. Downstream of Pillars 1–4, never a
// separate data source (CLAUDE.md §2): readiness comes from computeCompletion()
// and time-to-deadline from daysUntil(), so every number here agrees with the
// list, the board and the reminder copy by construction.
//
// Pure and `now`-injectable; no Prisma import, so it unit-tests without a
// database. The page does the querying.

/** Stages where the application is over — a result, not work in flight. */
const TERMINAL_STAGES: StageValue[] = ["OFFER", "REJECTED"];

export function isTerminal(stage: StageValue): boolean {
  return TERMINAL_STAGES.includes(stage);
}

export interface DashboardOpportunity {
  id: string;
  title: string;
  organization: string | null;
  deadline: Date | null;
  stage: StageValue;
  requiredMaterials: { status: MaterialStatusValue }[];
}

export interface DashboardEntry {
  id: string;
  title: string;
  organization: string | null;
  deadline: Date | null;
  stage: StageValue;
  percent: number;
  ready: number;
  total: number;
  /** Calendar days until the deadline; negative once passed. Null if no date. */
  daysLeft: number | null;
}

export interface DashboardSummary {
  /** In-flight opportunities — terminal stages excluded. */
  activeCount: number;
  /** Active, with a deadline inside the next 7 days and not yet passed. */
  dueThisWeek: number;
  /** Active and already past deadline. Surfaced rather than hidden (§4). */
  overdue: number;
  offers: number;
  documentsReady: number;
  documentsTotal: number;
  /** Mean readiness across active opportunities, 0–100. */
  averageReadiness: number;
  /** Soonest-deadline active opportunity — overdue outranks upcoming. */
  mostUrgent: DashboardEntry | null;
  /** Active, dated, soonest first. */
  upcoming: DashboardEntry[];
}

function toEntry(o: DashboardOpportunity, now: Date): DashboardEntry {
  const completion = computeCompletion(o.requiredMaterials);
  return {
    id: o.id,
    title: o.title,
    organization: o.organization,
    deadline: o.deadline,
    stage: o.stage,
    percent: completion.percent,
    ready: completion.ready,
    total: completion.total,
    daysLeft: o.deadline ? daysUntil(o.deadline, now) : null,
  };
}

/**
 * Builds the whole dashboard in one pass.
 *
 * `upcomingLimit` bounds the list only — every count above is computed over the
 * full set, so the headline numbers never silently disagree with the list
 * beneath them.
 */
export function buildDashboard(
  opportunities: DashboardOpportunity[],
  now: Date = new Date(),
  upcomingLimit = 5,
): DashboardSummary {
  const entries = opportunities.map((o) => toEntry(o, now));
  const active = entries.filter((e) => !isTerminal(e.stage));

  // Document counts span every opportunity, including terminal ones: "12 of 20
  // documents ready" is a record of work done, and shrinking it when an
  // application resolves would make the number look like it went backwards.
  const documentsReady = entries.reduce((sum, e) => sum + e.ready, 0);
  const documentsTotal = entries.reduce((sum, e) => sum + e.total, 0);

  const dated = active
    .filter((e) => e.daysLeft !== null)
    .sort((a, b) => (a.daysLeft as number) - (b.daysLeft as number));

  const averageReadiness =
    active.length === 0
      ? 0
      : Math.round(active.reduce((sum, e) => sum + e.percent, 0) / active.length);

  return {
    activeCount: active.length,
    dueThisWeek: dated.filter(
      (e) => (e.daysLeft as number) >= 0 && (e.daysLeft as number) <= 7,
    ).length,
    overdue: dated.filter((e) => (e.daysLeft as number) < 0).length,
    offers: entries.filter((e) => e.stage === "OFFER").length,
    documentsReady,
    documentsTotal,
    averageReadiness,
    // dated is sorted ascending and negatives sort first, so the most overdue
    // outranks the soonest upcoming — which is the honest ordering.
    mostUrgent: dated[0] ?? null,
    upcoming: dated.slice(0, upcomingLimit),
  };
}
