import { describe, it, expect } from "vitest";
import {
  LETTER_LEAD_DAYS,
  NUDGE_AFTER_DAYS,
  buildLetterWatch,
  daysSinceRequested,
  describeRecommender,
  isRecommendation,
  needsAction,
  recommenderState,
  suggestLetterDueDate,
  type RecommenderMaterial,
} from "./recommenders";

const NOW = new Date("2026-08-18T09:00:00Z");

function inDays(days: number, hour = 12): Date {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
}

function letter(over: Partial<RecommenderMaterial> = {}): RecommenderMaterial {
  return {
    status: "MISSING",
    kind: "RECOMMENDATION",
    recommenderName: "Prof. Adeyemi",
    requestedAt: null,
    dueDate: null,
    ...over,
  };
}

describe("isRecommendation", () => {
  it("distinguishes letters from documents", () => {
    expect(isRecommendation({ kind: "RECOMMENDATION" })).toBe(true);
    expect(isRecommendation({ kind: "DOCUMENT" })).toBe(false);
  });
});

describe("suggestLetterDueDate", () => {
  it("lands the default lead time before the deadline", () => {
    const due = suggestLetterDueDate(inDays(30), LETTER_LEAD_DAYS);
    expect(due).not.toBeNull();
    // 30 days out minus the 14-day lead = 16 days out.
    expect(due!.toISOString().slice(0, 10)).toBe(
      inDays(30 - LETTER_LEAD_DAYS).toISOString().slice(0, 10),
    );
  });

  it("returns null without a deadline rather than inventing one", () => {
    expect(suggestLetterDueDate(null)).toBeNull();
    expect(suggestLetterDueDate(undefined)).toBeNull();
    expect(suggestLetterDueDate("not-a-date")).toBeNull();
  });

  it("still suggests a date when the deadline is already close", () => {
    // 3 days out minus a 14-day lead is in the past. That's honest: the letter
    // is already late, and the UI should say so rather than hide it.
    const due = suggestLetterDueDate(inDays(3));
    expect(due!.getTime()).toBeLessThan(NOW.getTime());
  });
});

describe("daysSinceRequested", () => {
  it("counts calendar days since the ask", () => {
    expect(daysSinceRequested(inDays(-12), NOW)).toBe(12);
    expect(daysSinceRequested(inDays(0), NOW)).toBe(0);
  });

  it("is null when nobody has been asked", () => {
    expect(daysSinceRequested(null, NOW)).toBeNull();
  });

  it("clamps a future request date to zero", () => {
    expect(daysSinceRequested(inDays(3), NOW)).toBe(0);
  });
});

describe("recommenderState", () => {
  it("is RECEIVED once the student marks it ready, whatever the dates say", () => {
    const m = letter({ status: "READY", dueDate: inDays(-30), requestedAt: null });
    expect(recommenderState(m, NOW)).toBe("RECEIVED");
  });

  it("treats IN_PROGRESS as still waiting — 'they said yes' is not 'it arrived'", () => {
    const m = letter({ status: "IN_PROGRESS", requestedAt: inDays(-2) });
    expect(recommenderState(m, NOW)).toBe("WAITING");
  });

  it("is UNASSIGNED with no recommender named", () => {
    expect(recommenderState(letter({ recommenderName: null }), NOW)).toBe("UNASSIGNED");
    expect(recommenderState(letter({ recommenderName: "   " }), NOW)).toBe("UNASSIGNED");
  });

  it("is NOT_ASKED once someone is named but no request was sent", () => {
    expect(recommenderState(letter({ requestedAt: null }), NOW)).toBe("NOT_ASKED");
  });

  it("is WAITING inside the nudge window", () => {
    const m = letter({ requestedAt: inDays(-(NUDGE_AFTER_DAYS - 1)), dueDate: inDays(10) });
    expect(recommenderState(m, NOW)).toBe("WAITING");
  });

  it("becomes NUDGE at the nudge threshold", () => {
    const m = letter({ requestedAt: inDays(-NUDGE_AFTER_DAYS), dueDate: inDays(10) });
    expect(recommenderState(m, NOW)).toBe("NUDGE");
  });

  it("is OVERDUE past the letter's own due date, outranking a nudge", () => {
    const m = letter({ requestedAt: inDays(-30), dueDate: inDays(-1) });
    expect(recommenderState(m, NOW)).toBe("OVERDUE");
  });

  it("is not overdue on the due date itself", () => {
    const m = letter({ requestedAt: inDays(-1), dueDate: inDays(0) });
    expect(recommenderState(m, NOW)).toBe("WAITING");
  });
});

describe("needsAction", () => {
  it("counts anything the student can act on today", () => {
    expect(needsAction("UNASSIGNED")).toBe(true);
    expect(needsAction("NOT_ASKED")).toBe(true);
    expect(needsAction("NUDGE")).toBe(true);
    expect(needsAction("OVERDUE")).toBe(true);
  });

  it("does not count patiently waiting or done", () => {
    expect(needsAction("WAITING")).toBe(false);
    expect(needsAction("RECEIVED")).toBe(false);
  });
});

describe("describeRecommender", () => {
  it("names the next move, not the status", () => {
    expect(describeRecommender(letter({ recommenderName: null }), NOW)).toMatch(
      /pick a recommender/i,
    );
    expect(describeRecommender(letter(), NOW)).toMatch(/hasn't been asked/i);
  });

  it("counts the wait when chasing", () => {
    const m = letter({ requestedAt: inDays(-12) });
    expect(describeRecommender(m, NOW)).toBe(
      "Asked 12 days ago, still nothing — nudge Prof. Adeyemi",
    );
  });

  it("says how late an overdue letter is", () => {
    const m = letter({ requestedAt: inDays(-20), dueDate: inDays(-3) });
    expect(describeRecommender(m, NOW)).toBe(
      "Prof. Adeyemi is 3 days past due — chase it",
    );
  });

  it("singularises one day", () => {
    const m = letter({ requestedAt: inDays(-20), dueDate: inDays(-1) });
    expect(describeRecommender(m, NOW)).toContain("1 day past due");
  });

  it("has a distinct phrasing for asking today", () => {
    expect(describeRecommender(letter({ requestedAt: inDays(0) }), NOW)).toBe(
      "Asked Prof. Adeyemi today",
    );
  });

  it("credits the recommender once the letter lands", () => {
    expect(describeRecommender(letter({ status: "READY" }), NOW)).toBe(
      "Prof. Adeyemi delivered",
    );
  });
});

describe("buildLetterWatch", () => {
  function source(
    id: string,
    materials: (Partial<RecommenderMaterial> & { id: string; label: string })[],
  ) {
    return {
      opportunityId: id,
      organization: `${id} Foundation`,
      title: `${id} Programme`,
      materials: materials.map((m) => ({ ...letter(), ...m })),
    };
  }

  it("ignores plain documents", () => {
    const rows = buildLetterWatch(
      [source("a", [{ id: "m1", label: "Personal statement", kind: "DOCUMENT" }])],
      NOW,
    );
    expect(rows).toEqual([]);
  });

  it("drops received letters — the list answers 'who do I chase'", () => {
    const rows = buildLetterWatch(
      [source("a", [{ id: "m1", label: "Reference", status: "READY" }])],
      NOW,
    );
    expect(rows).toEqual([]);
  });

  it("sorts worst-first: overdue, then nudge, then unassigned, then unasked, then waiting", () => {
    const rows = buildLetterWatch(
      [
        source("a", [
          { id: "waiting", label: "L1", requestedAt: inDays(-1) },
          { id: "overdue", label: "L2", requestedAt: inDays(-30), dueDate: inDays(-2) },
          { id: "notasked", label: "L3" },
          { id: "nudge", label: "L4", requestedAt: inDays(-15) },
          { id: "unassigned", label: "L5", recommenderName: null },
        ]),
      ],
      NOW,
      10,
    );
    expect(rows.map((r) => r.id)).toEqual([
      "overdue",
      "nudge",
      "unassigned",
      "notasked",
      "waiting",
    ]);
  });

  it("breaks ties on the letter's own due date, soonest first", () => {
    const rows = buildLetterWatch(
      [
        source("a", [
          { id: "later", label: "L1", dueDate: inDays(20) },
          { id: "sooner", label: "L2", dueDate: inDays(4) },
          { id: "undated", label: "L3", dueDate: null },
        ]),
      ],
      NOW,
      10,
    );
    expect(rows.map((r) => r.id)).toEqual(["sooner", "later", "undated"]);
  });

  it("falls back to the programme title when there is no organisation", () => {
    const rows = buildLetterWatch(
      [
        {
          opportunityId: "a",
          organization: null,
          title: "Chevening Scholarship",
          materials: [{ ...letter(), id: "m1", label: "Reference" }],
        },
      ],
      NOW,
    );
    expect(rows[0].context).toBe("Chevening Scholarship");
  });

  it("respects the limit and reports the worst rows within it", () => {
    const rows = buildLetterWatch(
      [
        source("a", [
          { id: "w1", label: "L1", requestedAt: inDays(-1) },
          { id: "w2", label: "L2", requestedAt: inDays(-1) },
          { id: "overdue", label: "L3", requestedAt: inDays(-30), dueDate: inDays(-2) },
        ]),
      ],
      NOW,
      1,
    );
    expect(rows.map((r) => r.id)).toEqual(["overdue"]);
  });
});
