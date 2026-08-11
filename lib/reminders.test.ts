import { describe, it, expect } from "vitest";
import {
  planReminders,
  reminderTime,
  reminderLabel,
  isReminderStale,
  REMINDER_HOUR_UTC,
} from "./reminders";

// A fixed "now" in the morning so window boundaries are unambiguous.
const NOW = new Date("2026-07-06T09:00:00Z");

// A deadline `days` from NOW, at 11pm UTC (the classic last-minute hour) to
// prove the reminder time is anchored to the day, not the deadline's hour.
function deadlineInDays(days: number): Date {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(23, 0, 0, 0);
  return d;
}

describe("reminderTime", () => {
  it("fires at REMINDER_HOUR_UTC on the offset day, ignoring the deadline's hour", () => {
    const deadline = new Date("2026-08-01T23:30:00Z");
    expect(reminderTime(deadline, 0).toISOString()).toBe(
      `2026-08-01T0${REMINDER_HOUR_UTC}:00:00.000Z`,
    );
    expect(reminderTime(deadline, 3).toISOString()).toBe("2026-07-29T08:00:00.000Z");
    expect(reminderTime(deadline, 7).toISOString()).toBe("2026-07-25T08:00:00.000Z");
  });

  it("handles month rollover when subtracting days", () => {
    const deadline = new Date("2026-08-02T10:00:00Z");
    expect(reminderTime(deadline, 7).toISOString()).toBe("2026-07-26T08:00:00.000Z");
  });
});

describe("planReminders", () => {
  it("returns [] when there is no deadline", () => {
    expect(planReminders(null, NOW)).toEqual([]);
    expect(planReminders(undefined, NOW)).toEqual([]);
  });

  it("returns [] for an unparseable date", () => {
    expect(planReminders("not-a-date", NOW)).toEqual([]);
  });

  it("plans all three windows for a far-off deadline, in order", () => {
    const plan = planReminders(deadlineInDays(30), NOW);
    expect(plan.map((p) => p.offsetDays)).toEqual([7, 3, 0]);
    // Chronological.
    expect(plan[0].scheduledFor.getTime()).toBeLessThan(plan[1].scheduledFor.getTime());
    expect(plan[1].scheduledFor.getTime()).toBeLessThan(plan[2].scheduledFor.getTime());
  });

  it("drops windows already in the past", () => {
    // Deadline 5 days out: the 7-days-out window has already passed.
    const plan = planReminders(deadlineInDays(5), NOW);
    expect(plan.map((p) => p.offsetDays)).toEqual([3, 0]);
  });

  it("plans nothing once even the morning-of window has passed", () => {
    // Deadline was yesterday — every window is in the past.
    expect(planReminders(deadlineInDays(-1), NOW)).toEqual([]);
  });

  it("accepts a date string", () => {
    const plan = planReminders(deadlineInDays(30).toISOString(), NOW);
    expect(plan).toHaveLength(3);
  });
});

describe("reminderLabel", () => {
  it("labels each window", () => {
    expect(reminderLabel(7)).toBe("7 days out");
    expect(reminderLabel(3)).toBe("3 days out");
    expect(reminderLabel(0)).toBe("due today");
  });
});

describe("isReminderStale", () => {
  it("is stale once the deadline day has passed", () => {
    expect(isReminderStale(deadlineInDays(-1), NOW)).toBe(true);
    expect(isReminderStale(deadlineInDays(-11), NOW)).toBe(true);
  });

  it("is not stale for future deadlines", () => {
    expect(isReminderStale(deadlineInDays(1), NOW)).toBe(false);
    expect(isReminderStale(deadlineInDays(7), NOW)).toBe(false);
  });

  // The regression that motivated this helper: the morning-of reminder fires at
  // 08:00 UTC on the deadline day. A deadline stored at midnight (a date picked
  // with no time) is technically 8 hours in the past by then — an instant
  // comparison would cancel the single most important email Appliq sends.
  it("keeps the morning-of reminder for a midnight deadline", () => {
    const midnightToday = new Date("2026-07-06T00:00:00Z");
    const dispatchTime = new Date("2026-07-06T08:00:00Z");
    expect(midnightToday.getTime()).toBeLessThan(dispatchTime.getTime());
    expect(isReminderStale(midnightToday, dispatchTime)).toBe(false);
  });

  it("keeps a late-evening deadline alive all through its own day", () => {
    const tonight = new Date("2026-07-06T23:00:00Z");
    expect(isReminderStale(tonight, new Date("2026-07-06T08:00:00Z"))).toBe(false);
    // ...and drops it the next morning, once the day is genuinely gone.
    expect(isReminderStale(tonight, new Date("2026-07-07T08:00:00Z"))).toBe(true);
  });
});
