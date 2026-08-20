// The dashboard's activity line — "you applied to 4 opportunities this week".
//
// Everything here is arithmetic over the student's own records, not a guess and
// not a model output. That is deliberate: this line sits at the top of the one
// product whose job is deadlines, and a number that is confidently wrong costs
// more trust than a line that simply says nothing happened. Where the data
// cannot answer a question, the copy declines to answer it.
//
// Pure and `now`-injectable, like urgency/reminders/recommenders. The page does
// the querying.

import { STAGE_ORDER, type StageValue } from "@/lib/pipeline";

/** The activity window. A week is the unit a student actually plans in. */
export const ACTIVITY_WINDOW_DAYS = 7;

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export interface StageEventInput {
  from: StageValue | null;
  to: StageValue;
  createdAt: Date;
}

export interface ActivityInput {
  /** Every stage event across the user's opportunities, any age. */
  events: StageEventInput[];
  /** Creation dates of the user's opportunities, any age. */
  createdAt: Date[];
}

export interface ActivitySummary {
  /** Opportunities first saved inside the window. */
  saved: number;
  /** Moved into APPLIED inside the window. */
  applied: number;
  /** Moved into INTERVIEW inside the window. */
  interviews: number;
  /** Moved into OFFER inside the window. */
  offers: number;
  /** Any forward move along STAGE_ORDER, excluding the genesis event. */
  advanced: number;
  /** True when nothing at all happened in the window. */
  quiet: boolean;
}

function within(date: Date, now: Date, days: number): boolean {
  const age = now.getTime() - date.getTime();
  // Future-dated rows (clock skew) count as "just now" rather than falling out
  // of the window entirely — they are still the most recent thing that happened.
  return age < days * MS_PER_DAY;
}

/** Position in the pipeline; -1 for anything unrecognised. */
function rank(stage: StageValue | null): number {
  return stage ? STAGE_ORDER.indexOf(stage) : -1;
}

/**
 * Was this a step forward? REJECTED is last in STAGE_ORDER for layout reasons,
 * so a naive index comparison would score a rejection as progress — it is
 * excluded explicitly rather than by reordering the shared constant.
 */
function isForward(e: StageEventInput): boolean {
  if (e.from === null) return false; // genesis: the opportunity appearing, not moving
  if (e.to === "REJECTED") return false;
  return rank(e.to) > rank(e.from);
}

export function buildActivity(
  input: ActivityInput,
  now: Date = new Date(),
  windowDays: number = ACTIVITY_WINDOW_DAYS,
): ActivitySummary {
  const recent = input.events.filter((e) => within(e.createdAt, now, windowDays));

  // `from !== null` excludes the genesis row and the backfill: an opportunity
  // created straight into APPLIED is a save, not an application submitted this
  // week, and counting it would inflate the headline number.
  const movedTo = (stage: StageValue) =>
    recent.filter((e) => e.to === stage && e.from !== null).length;

  const saved = input.createdAt.filter((d) => within(d, now, windowDays)).length;
  const applied = movedTo("APPLIED");
  const interviews = movedTo("INTERVIEW");
  const offers = movedTo("OFFER");
  const advanced = recent.filter(isForward).length;

  return {
    saved,
    applied,
    interviews,
    offers,
    advanced,
    quiet: saved === 0 && advanced === 0,
  };
}

// ---------------------------------------------------------------------------
// Weekly series (the activity chart)
// ---------------------------------------------------------------------------

export interface WeekBucket {
  /** Start of the 7-day bucket, inclusive. */
  start: Date;
  /** Opportunities first saved in this bucket. */
  saved: number;
  /** Moved into APPLIED in this bucket. */
  applied: number;
}

/**
 * The last `weeks` seven-day buckets, oldest first.
 *
 * Rolling buckets anchored to `now` rather than calendar weeks: a student
 * looking at this on a Wednesday wants "the last eight weeks", and a calendar
 * grid would show a stub week whose short bar looks like a collapse in effort
 * rather than a Monday.
 */
export function buildWeeklyActivity(
  input: ActivityInput,
  now: Date = new Date(),
  weeks = 8,
): WeekBucket[] {
  const buckets: WeekBucket[] = Array.from({ length: weeks }, (_, i) => ({
    // Bucket 0 is the oldest; the last bucket ends at `now`.
    start: new Date(now.getTime() - (weeks - i) * 7 * MS_PER_DAY),
    saved: 0,
    applied: 0,
  }));

  /** Bucket index for a date, or -1 when it falls outside the window. */
  const indexOf = (d: Date): number => {
    const agoDays = (now.getTime() - d.getTime()) / MS_PER_DAY;
    // Future-dated rows land in the newest bucket, matching within().
    if (agoDays < 0) return weeks - 1;
    const idx = weeks - 1 - Math.floor(agoDays / 7);
    return idx >= 0 && idx < weeks ? idx : -1;
  };

  for (const d of input.createdAt) {
    const i = indexOf(d);
    if (i >= 0) buckets[i].saved += 1;
  }
  for (const e of input.events) {
    // Same rule as buildActivity: a genesis row is the opportunity appearing,
    // which `createdAt` already counts as a save. Counting it here too would
    // double it.
    if (e.from === null || e.to !== "APPLIED") continue;
    const i = indexOf(e.createdAt);
    if (i >= 0) buckets[i].applied += 1;
  }

  return buckets;
}

// ---------------------------------------------------------------------------
// Copy
// ---------------------------------------------------------------------------

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * The activity sentence. Competent-friend tone, direct and a little wry
 * (CLAUDE.md §4) — it reports what happened and, when there's something left
 * to do, says so without cheerleading.
 *
 * Ordered by how much the news is worth: an offer outranks an interview
 * outranks an application. Only the best thing that happened gets the sentence,
 * because a line that lists everything reads like a log, not a greeting.
 */
export function activityLine(a: ActivitySummary, openCount: number): string {
  const tail =
    openCount > 0
      ? ` ${plural(openCount, "application is", "applications are")} still waiting on you.`
      : "";

  if (a.offers > 0) {
    return `${plural(a.offers, "offer", "offers")} this week. That's the whole point.`;
  }
  if (a.interviews > 0) {
    return `You reached interview on ${plural(a.interviews, "application", "applications")} this week.${tail}`;
  }
  if (a.applied > 0) {
    return `You applied to ${plural(a.applied, "opportunity", "opportunities")} this week.${tail}`;
  }
  if (a.saved > 0 && a.advanced > 0) {
    return `You saved ${plural(a.saved, "opportunity", "opportunities")} and moved ${plural(a.advanced, "one", "others")} forward this week.${tail}`;
  }
  if (a.saved > 0) {
    return `You saved ${plural(a.saved, "opportunity", "opportunities")} this week — now build the checklists.`;
  }
  if (a.advanced > 0) {
    return `You moved ${plural(a.advanced, "application", "applications")} forward this week.${tail}`;
  }
  // Quiet week. No motivational filler — just the honest state, which is more
  // useful than encouragement a student didn't earn and can't act on.
  return openCount > 0
    ? `Nothing moved this week.${tail}`
    : "Nothing moved this week.";
}
