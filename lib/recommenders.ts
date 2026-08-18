// Recommendation letters — the one checklist item the student does not control.
//
// Every other required material is work you can sit down and finish. A letter
// is work *someone else* has to do, which means the only moves available are
// "pick who to ask", "ask them", and "chase them". Treating it like a document
// hides the failure mode that actually loses applications: the student marks
// the letter Missing, waits politely, and discovers three days out that the
// professor forgot.
//
// So a letter has its own due date, deliberately earlier than the application
// deadline (a recommender who delivers ON the deadline has delivered late), and
// its own derived state that says what to do next.
//
// Pure and `now`-injectable, like lib/urgency and lib/reminders — colour comes
// from getUrgency() on the letter's own due date, so letters never invent a
// private urgency language (CLAUDE.md §4).

import { daysUntil } from "@/lib/urgency";
import type { MaterialStatusValue } from "@/lib/completion";

/**
 * How far before the application deadline a letter should land, by default.
 * Two weeks is the buffer that makes a forgotten letter recoverable: it leaves
 * room to nudge twice, and still to find a different recommender if the first
 * one goes quiet. Suggested in the UI, never written without confirmation.
 */
export const LETTER_LEAD_DAYS = 14;

/**
 * How long a request can sit unanswered before it's worth chasing. Ten days is
 * long enough not to badger a professor who is simply busy, short enough that a
 * nudge still leaves time before a due date set with LETTER_LEAD_DAYS.
 */
export const NUDGE_AFTER_DAYS = 10;

export type RecommenderState =
  /** No recommender chosen yet — the student hasn't decided who to ask. */
  | "UNASSIGNED"
  /** Someone is named, but they haven't actually been asked. */
  | "NOT_ASKED"
  /** Asked, waiting, still comfortably inside the window. */
  | "WAITING"
  /** Asked a while ago with nothing back — time to chase. */
  | "NUDGE"
  /** Past the letter's own due date and still not in. */
  | "OVERDUE"
  /** The letter is in. */
  | "RECEIVED";

export interface RecommenderMaterial {
  status: MaterialStatusValue;
  kind: MaterialKindValue;
  recommenderName: string | null;
  requestedAt: Date | null;
  dueDate: Date | null;
}

/** Mirrors the Prisma MaterialKind enum without importing the client. */
export type MaterialKindValue = "DOCUMENT" | "RECOMMENDATION";

export function isRecommendation(m: { kind: MaterialKindValue }): boolean {
  return m.kind === "RECOMMENDATION";
}

/**
 * A suggested due date for the letter: LETTER_LEAD_DAYS before the application
 * deadline. Null when the opportunity has no deadline — there is nothing to
 * count back from, and inventing a date would be a lie the student then has to
 * chase. Returns a date at the same clock time as the deadline so the value
 * round-trips cleanly through a `yyyy-mm-dd` input.
 */
export function suggestLetterDueDate(
  deadline: Date | string | null | undefined,
  leadDays: number = LETTER_LEAD_DAYS,
): Date | null {
  if (!deadline) return null;
  const d = deadline instanceof Date ? deadline : new Date(deadline);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getTime() - leadDays * 24 * 60 * 60 * 1000);
}

/** Whole days since the request was sent; null if it hasn't been sent. */
export function daysSinceRequested(
  requestedAt: Date | null,
  now: Date = new Date(),
): number | null {
  if (!requestedAt) return null;
  // Negated daysUntil so this shares one calendar-day definition with urgency;
  // a request "sent" in the future (clock skew, typo) reads as 0, not negative.
  return Math.max(0, -daysUntil(requestedAt, now));
}

/**
 * What's actually going on with this letter. Precedence runs from settled to
 * urgent to merely unstarted: a received letter is done regardless of dates,
 * and being past the due date outranks being merely overdue for a nudge.
 */
export function recommenderState(
  m: RecommenderMaterial,
  now: Date = new Date(),
): RecommenderState {
  // READY is the student's own signal that the letter landed. IN_PROGRESS is
  // not "received" — for a letter it means "they said yes", which is still
  // waiting.
  if (m.status === "READY") return "RECEIVED";
  if (!m.recommenderName?.trim()) return "UNASSIGNED";
  if (!m.requestedAt) return "NOT_ASKED";

  if (m.dueDate && daysUntil(m.dueDate, now) < 0) return "OVERDUE";

  const waited = daysSinceRequested(m.requestedAt, now);
  if (waited !== null && waited >= NUDGE_AFTER_DAYS) return "NUDGE";

  return "WAITING";
}

/**
 * The one line shown under a letter's label. Competent-friend tone, direct and
 * a little wry (CLAUDE.md §4) — it names the next move, not the status.
 */
export function describeRecommender(
  m: RecommenderMaterial,
  now: Date = new Date(),
): string {
  const state = recommenderState(m, now);
  const who = m.recommenderName?.trim();

  switch (state) {
    case "RECEIVED":
      return who ? `${who} delivered` : "Letter received";
    case "UNASSIGNED":
      return "No one asked yet — pick a recommender";
    case "NOT_ASKED":
      return `${who} hasn't been asked yet`;
    case "OVERDUE": {
      const late = Math.abs(daysUntil(m.dueDate as Date, now));
      return `${who} is ${late} day${late === 1 ? "" : "s"} past due — chase it`;
    }
    case "NUDGE": {
      const waited = daysSinceRequested(m.requestedAt, now) as number;
      return `Asked ${waited} days ago, still nothing — nudge ${who}`;
    }
    case "WAITING": {
      const waited = daysSinceRequested(m.requestedAt, now) as number;
      if (waited === 0) return `Asked ${who} today`;
      return `Waiting on ${who} · asked ${waited} day${waited === 1 ? "" : "s"} ago`;
    }
  }
}

/** Short state label for the pill next to a letter. */
export function recommenderStateLabel(state: RecommenderState): string {
  const labels: Record<RecommenderState, string> = {
    UNASSIGNED: "Unassigned",
    NOT_ASKED: "Not asked",
    WAITING: "Waiting",
    NUDGE: "Nudge",
    OVERDUE: "Overdue",
    RECEIVED: "Received",
  };
  return labels[state];
}

/**
 * States that want the student to do something today. Used to count the badge
 * on the dashboard's letters card — "waiting politely" is not a task, but
 * "nobody has been asked" and "they're late" both are.
 */
export function needsAction(state: RecommenderState): boolean {
  return state === "UNASSIGNED" || state === "NOT_ASKED" || state === "NUDGE" || state === "OVERDUE";
}

// ---------------------------------------------------------------------------
// Dashboard aggregation
// ---------------------------------------------------------------------------

export interface LetterSource {
  opportunityId: string;
  organization: string | null;
  title: string;
  materials: (RecommenderMaterial & { id: string; label: string })[];
}

export interface LetterRow {
  id: string;
  opportunityId: string;
  /** The document's label, e.g. "Recommendation letter — academic". */
  label: string;
  /** Organisation if we have one, else the programme title — never blank. */
  context: string;
  recommenderName: string | null;
  state: RecommenderState;
  description: string;
  /** Days until the letter's own due date; negative once past. Null if undated. */
  daysLeft: number | null;
  dueDate: Date | null;
}

const STATE_RANK: Record<RecommenderState, number> = {
  OVERDUE: 5,
  NUDGE: 4,
  UNASSIGNED: 3,
  NOT_ASKED: 2,
  WAITING: 1,
  RECEIVED: 0,
};

/**
 * Every outstanding letter across the given opportunities, worst first.
 *
 * Received letters are dropped: this list exists to answer "who do I have to
 * chase", and a delivered letter is not an answer to that. Ties inside a state
 * break on the letter's own due date, soonest first.
 */
export function buildLetterWatch(
  sources: LetterSource[],
  now: Date = new Date(),
  limit = 5,
): LetterRow[] {
  const rows: LetterRow[] = [];

  for (const src of sources) {
    for (const m of src.materials) {
      if (!isRecommendation(m)) continue;
      const state = recommenderState(m, now);
      if (state === "RECEIVED") continue;

      rows.push({
        id: m.id,
        opportunityId: src.opportunityId,
        label: m.label,
        context: src.organization ?? src.title,
        recommenderName: m.recommenderName,
        state,
        description: describeRecommender(m, now),
        daysLeft: m.dueDate ? daysUntil(m.dueDate, now) : null,
        dueDate: m.dueDate,
      });
    }
  }

  return rows
    .sort((a, b) => {
      const byState = STATE_RANK[b.state] - STATE_RANK[a.state];
      if (byState !== 0) return byState;
      // Undated letters sort after dated ones — a date is more actionable.
      if (a.daysLeft === null) return b.daysLeft === null ? 0 : 1;
      if (b.daysLeft === null) return -1;
      return a.daysLeft - b.daysLeft;
    })
    .slice(0, limit);
}
