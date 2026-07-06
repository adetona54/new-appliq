// Pillar 4 urgency — the single definition of hot/warm/cool, derived from the
// deadline at read time (there is intentionally no `urgency` column; see
// prisma/schema.prisma). Every screen imports this so the thresholds match
// exactly (CLAUDE.md §2 Pillar 4 / §4 "urgency is honest, not decorative").
//
//   hot   ≤ 7 days out  (includes overdue)
//   warm  ≤ 14 days out
//   cool  > 14 days out
//
// Dependency-free and `now`-injectable so it's deterministically testable.

export type Urgency = "hot" | "warm" | "cool";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function utcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Calendar days from `now` to `deadline` — the difference in dates, ignoring
 * time of day. So a deadline at 11pm tonight is 0 ("today"), tomorrow is 1, and
 * boundaries (7, 14) are stable regardless of the hour. Negative once passed.
 *
 * Computed in UTC for determinism. This is intentionally NOT timezone-aware —
 * near-midnight, a user's local date can differ from UTC by a day. Proper
 * per-user timezone handling belongs to Pillar 3 (reminders); revisit there.
 */
export function daysUntil(deadline: Date, now: Date = new Date()): number {
  return Math.round((utcMidnight(deadline) - utcMidnight(now)) / MS_PER_DAY);
}

/**
 * Returns the urgency band, or null when there is no deadline (nothing to be
 * urgent about yet).
 */
export function getUrgency(
  deadline: Date | string | null | undefined,
  now: Date = new Date(),
): Urgency | null {
  if (!deadline) return null;
  const date = deadline instanceof Date ? deadline : new Date(deadline);
  if (Number.isNaN(date.getTime())) return null;

  const days = daysUntil(date, now);
  if (days <= 7) return "hot";
  if (days <= 14) return "warm";
  return "cool";
}
