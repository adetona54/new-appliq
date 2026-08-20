import { describe, it, expect } from "vitest";
import {
  ACTIVITY_WINDOW_DAYS,
  activityLine,
  buildActivity,
  buildWeeklyActivity,
  type ActivityInput,
  type StageEventInput,
} from "./activity";
import type { StageValue } from "./pipeline";

const NOW = new Date("2026-08-19T09:00:00Z");

function daysAgo(days: number): Date {
  return new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);
}

function ev(
  from: StageValue | null,
  to: StageValue,
  days: number,
): StageEventInput {
  return { from, to, createdAt: daysAgo(days) };
}

function input(over: Partial<ActivityInput> = {}): ActivityInput {
  return { events: [], createdAt: [], ...over };
}

describe("buildActivity", () => {
  it("counts opportunities saved inside the window", () => {
    const a = buildActivity(
      input({ createdAt: [daysAgo(1), daysAgo(6), daysAgo(30)] }),
      NOW,
    );
    expect(a.saved).toBe(2);
  });

  it("counts moves into APPLIED", () => {
    const a = buildActivity(
      input({ events: [ev("SAVED", "APPLIED", 2), ev("SAVED", "APPLIED", 3)] }),
      NOW,
    );
    expect(a.applied).toBe(2);
    expect(a.advanced).toBe(2);
  });

  it("ignores events older than the window", () => {
    const a = buildActivity(
      input({ events: [ev("SAVED", "APPLIED", ACTIVITY_WINDOW_DAYS + 1)] }),
      NOW,
    );
    expect(a.applied).toBe(0);
    expect(a.quiet).toBe(true);
  });

  it("does not count the genesis event as activity", () => {
    // The backfill writes `null -> SAVED`; an opportunity merely existing is
    // not something the student did this week.
    const a = buildActivity(input({ events: [ev(null, "SAVED", 1)] }), NOW);
    expect(a.advanced).toBe(0);
    expect(a.quiet).toBe(true);
  });

  it("does not count an opportunity created straight into APPLIED as an application", () => {
    // Otherwise importing a finished application inflates the headline number.
    const a = buildActivity(input({ events: [ev(null, "APPLIED", 1)] }), NOW);
    expect(a.applied).toBe(0);
  });

  it("does not score a rejection as forward progress", () => {
    // REJECTED sits last in STAGE_ORDER for layout reasons, so a naive index
    // comparison would read it as the biggest advance possible.
    const a = buildActivity(
      input({ events: [ev("INTERVIEW", "REJECTED", 1)] }),
      NOW,
    );
    expect(a.advanced).toBe(0);
    expect(a.quiet).toBe(true);
  });

  it("does not score a backward move as progress", () => {
    const a = buildActivity(input({ events: [ev("INTERVIEW", "APPLIED", 1)] }), NOW);
    expect(a.advanced).toBe(0);
  });

  it("counts interviews and offers separately", () => {
    const a = buildActivity(
      input({
        events: [ev("APPLIED", "INTERVIEW", 1), ev("INTERVIEW", "OFFER", 2)],
      }),
      NOW,
    );
    expect(a.interviews).toBe(1);
    expect(a.offers).toBe(1);
    expect(a.advanced).toBe(2);
  });

  it("treats a future-dated row as just-now rather than dropping it", () => {
    const a = buildActivity(
      input({ events: [{ from: "SAVED", to: "APPLIED", createdAt: daysAgo(-2) }] }),
      NOW,
    );
    expect(a.applied).toBe(1);
  });

  it("is quiet when nothing happened", () => {
    expect(buildActivity(input(), NOW).quiet).toBe(true);
  });
});

describe("activityLine", () => {
  const base = buildActivity(input(), NOW);

  it("leads with an offer over everything else", () => {
    const line = activityLine(
      { ...base, offers: 1, interviews: 2, applied: 3, saved: 4 },
      5,
    );
    expect(line).toBe("1 offer this week. That's the whole point.");
  });

  it("reports applications with what is still outstanding", () => {
    expect(activityLine({ ...base, applied: 4 }, 3)).toBe(
      "You applied to 4 opportunities this week. 3 applications are still waiting on you.",
    );
  });

  it("singularises correctly", () => {
    expect(activityLine({ ...base, applied: 1 }, 1)).toBe(
      "You applied to 1 opportunity this week. 1 application is still waiting on you.",
    );
  });

  it("drops the tail when nothing is outstanding", () => {
    expect(activityLine({ ...base, applied: 2 }, 0)).toBe(
      "You applied to 2 opportunities this week.",
    );
  });

  it("nudges toward checklists when opportunities were only saved", () => {
    expect(activityLine({ ...base, saved: 3 }, 3)).toMatch(/build the checklists/);
  });

  it("states a quiet week plainly, with no motivational filler", () => {
    const line = activityLine({ ...base, quiet: true }, 2);
    expect(line).toBe("Nothing moved this week. 2 applications are still waiting on you.");
    expect(line).not.toMatch(/keep going|you've got this|great|!/i);
  });

  it("says nothing extra when a quiet week has nothing outstanding either", () => {
    expect(activityLine({ ...base, quiet: true }, 0)).toBe("Nothing moved this week.");
  });
});

describe("buildWeeklyActivity", () => {
  it("returns the requested number of buckets, oldest first", () => {
    const b = buildWeeklyActivity(input(), NOW, 8);
    expect(b).toHaveLength(8);
    expect(b[0].start.getTime()).toBeLessThan(b[7].start.getTime());
  });

  it("buckets saves by age", () => {
    const b = buildWeeklyActivity(
      input({ createdAt: [daysAgo(1), daysAgo(3), daysAgo(10)] }),
      NOW,
      8,
    );
    expect(b[7].saved).toBe(2); // this week
    expect(b[6].saved).toBe(1); // last week
  });

  it("drops anything older than the window rather than piling it into bucket 0", () => {
    const b = buildWeeklyActivity(input({ createdAt: [daysAgo(200)] }), NOW, 8);
    expect(b.reduce((s, x) => s + x.saved, 0)).toBe(0);
  });

  it("counts applications from real moves only, never the genesis row", () => {
    const b = buildWeeklyActivity(
      input({ events: [ev(null, "APPLIED", 1), ev("SAVED", "APPLIED", 1)] }),
      NOW,
      8,
    );
    expect(b[7].applied).toBe(1);
  });

  it("ignores stage moves that are not into APPLIED", () => {
    const b = buildWeeklyActivity(
      input({ events: [ev("APPLIED", "INTERVIEW", 1)] }),
      NOW,
      8,
    );
    expect(b.reduce((s, x) => s + x.applied, 0)).toBe(0);
  });

  it("puts a future-dated row in the newest bucket", () => {
    const b = buildWeeklyActivity(input({ createdAt: [daysAgo(-3)] }), NOW, 8);
    expect(b[7].saved).toBe(1);
  });
});
