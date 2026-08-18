import { computeCompletion, type MaterialStatusValue } from "@/lib/completion";
import { daysUntil, getUrgency, type Urgency } from "@/lib/urgency";
import type { StageValue } from "@/lib/pipeline";
import type { MaterialKindValue } from "@/lib/recommenders";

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
  /** All active entries, soonest deadline first (undated last) — the
      dashboard's applications list renders the whole set. */
  active: DashboardEntry[];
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
    active: [...dated, ...active.filter((e) => e.daysLeft === null)],
  };
}

// ---------------------------------------------------------------------------
// Dashboard-redesign helpers (composition per docs/spike/reference-dashboard-*).
// Same rules as above: pure, now-injectable, downstream of Pillars 1–4.
// ---------------------------------------------------------------------------

export interface CalendarCell {
  /** Day of month; null = padding cell before the 1st (render muted/empty). */
  day: number | null;
  today: boolean;
  /** Hottest urgency among deadlines falling on this day; null = none. */
  urgency: Urgency | null;
}

export interface CalendarMonth {
  /** e.g. "August 2026". */
  monthLabel: string;
  cells: CalendarCell[];
}

/**
 * A one-month calendar grid (Sunday-first) with deadline dots. Multiple
 * deadlines on one day collapse to a single dot at the hottest urgency —
 * the dot says "how urgent is this day", not "how many".
 */
export function buildCalendar(
  deadlines: (Date | string | null)[],
  now: Date = new Date(),
): CalendarMonth {
  const byDay = new Map<number, Urgency>();
  for (const d of deadlines) {
    if (!d) continue;
    const date = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(date.getTime())) continue;
    const y = date.getFullYear();
    const m = date.getMonth();
    if (y !== now.getFullYear() || m !== now.getMonth()) continue;
    const urgency = getUrgency(date, now);
    // Past deadlines are the attention list's job; the calendar is forward-
    // looking. getUrgency alone can't gate this — it reads overdue as "hot".
    if (!urgency || daysUntil(date, now) < 0) continue;
    const rank: Record<Urgency, number> = { hot: 3, warm: 2, cool: 1 };
    const prev = byDay.get(date.getDate());
    if (!prev || rank[urgency] > rank[prev]) byDay.set(date.getDate(), urgency);
  }

  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // getDay() is Sunday=0, which is our column order — no shift needed.
  const leading = new Date(year, month, 1).getDay();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < leading; i++) cells.push({ day: null, today: false, urgency: null });
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      day,
      today: day === now.getDate(),
      urgency: byDay.get(day) ?? null,
    });
  }

  return {
    monthLabel: now.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
    cells,
  };
}

export interface AttentionMaterial {
  id: string;
  label: string;
  status: MaterialStatusValue;
  /** Optional so callers that don't track letters (and tests) can omit it. */
  kind?: MaterialKindValue;
}

export interface AttentionSource {
  id: string;
  organization: string | null;
  materials: AttentionMaterial[];
}

export interface AttentionRow {
  /** Opportunity to open when the row is tapped (first missing occurrence). */
  opportunityId: string;
  label: string;
  /** First occurrence's organisation, shown when the row isn't shared. */
  organization: string | null;
  /** Present when the same document is missing on several applications. */
  sharedAcross: number | null;
  status: MaterialStatusValue;
}

/**
 * The "needs attention" list: every non-ready document across active
 * applications, grouped by label. A document required by several applications
 * (a CV, a transcript) collapses into one "shared across N" row — that shared
 * leverage is exactly the insight a student can't see by opening folders.
 *
 * Recommendation letters are excluded: they have their own card
 * (buildLetterWatch), and listing them here too would double-count the same
 * work and — worse — file "chase your professor" under a list of things the
 * student can sit down and finish tonight.
 */
export function buildAttention(
  sources: AttentionSource[],
  limit = 6,
): AttentionRow[] {
  // Track every occurrence; prefer MISSING over IN_PROGRESS for the row's
  // state (missing is the louder problem), and keep the first opportunity id.
  const groups = new Map<
    string,
    {
      label: string;
      opportunityId: string;
      organization: string | null;
      missing: number;
      inProgress: number;
    }
  >();
  for (const src of sources) {
    for (const m of src.materials) {
      if (m.status === "READY") continue;
      if (m.kind === "RECOMMENDATION") continue;
      const g = groups.get(m.label) ?? {
        label: m.label,
        opportunityId: src.id,
        organization: src.organization,
        missing: 0,
        inProgress: 0,
      };
      if (m.status === "MISSING") g.missing += 1;
      else g.inProgress += 1;
      groups.set(m.label, g);
    }
  }

  return [...groups.values()]
    .sort((a, b) => b.missing - a.missing || b.inProgress - a.inProgress)
    .slice(0, limit)
    .map((g) => ({
      opportunityId: g.opportunityId,
      label: g.label,
      organization: g.organization,
      sharedAcross:
        g.missing + g.inProgress > 1 ? g.missing + g.inProgress : null,
      status: g.missing > 0 ? ("MISSING" as const) : ("IN_PROGRESS" as const),
    }));
}
