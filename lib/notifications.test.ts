import { describe, expect, it } from "vitest";
import {
  bandFor,
  diffNotifications,
  expectedNotifications,
} from "./notifications";

const NOW = new Date("2026-08-17T10:00:00Z");

function daysFrom(days: number): Date {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(10, 0, 0, 0); // mid-day UTC: stable in the local timezone
  return d;
}

describe("bandFor", () => {
  it("maps days-left to the tightest band, null beyond 7 days", () => {
    expect(bandFor(-5)).toBe("DEADLINE_OVERDUE");
    expect(bandFor(0)).toBe("DEADLINE_TODAY");
    expect(bandFor(1)).toBe("DEADLINE_3D");
    expect(bandFor(3)).toBe("DEADLINE_3D");
    expect(bandFor(4)).toBe("DEADLINE_7D");
    expect(bandFor(7)).toBe("DEADLINE_7D");
    expect(bandFor(8)).toBeNull();
  });
});

describe("expectedNotifications", () => {
  it("includes active dated opportunities inside 7 days or overdue", () => {
    const expected = expectedNotifications(
      [
        { id: "hot", deadline: daysFrom(2), stage: "SAVED" },
        { id: "warm", deadline: daysFrom(6), stage: "APPLIED" },
        { id: "over", deadline: daysFrom(-1), stage: "SAVED" },
        { id: "far", deadline: daysFrom(20), stage: "SAVED" },
        { id: "undated", deadline: null, stage: "SAVED" },
        { id: "done", deadline: daysFrom(2), stage: "REJECTED" },
      ],
      NOW,
    );
    expect(expected.get("hot")).toBe("DEADLINE_3D");
    expect(expected.get("warm")).toBe("DEADLINE_7D");
    expect(expected.get("over")).toBe("DEADLINE_OVERDUE");
    expect(expected.has("far")).toBe(false);
    expect(expected.has("undated")).toBe(false);
    expect(expected.has("done")).toBe(false);
  });
});

describe("diffNotifications", () => {
  const expected = new Map([
    ["a", "DEADLINE_3D" as const],
    ["b", "DEADLINE_7D" as const],
    ["c", "DEADLINE_OVERDUE" as const],
  ]);

  it("plans creates, escalations, and prunes", () => {
    const diff = diffNotifications(expected, [
      { id: "n1", opportunityId: "a", kind: "DEADLINE_7D" }, // escalated → update
      { id: "n2", opportunityId: "b", kind: "DEADLINE_7D" }, // unchanged
      { id: "n3", opportunityId: "gone", kind: "DEADLINE_3D" }, // reason vanished → delete
    ]);
    expect(diff.toCreate).toEqual([{ opportunityId: "c", kind: "DEADLINE_OVERDUE" }]);
    expect(diff.toUpdate).toEqual([{ id: "n1", kind: "DEADLINE_3D" }]);
    expect(diff.toDeleteIds).toEqual(["n3"]);
  });

  it("is a no-op when the stored set matches", () => {
    const diff = diffNotifications(expected, [
      { id: "n1", opportunityId: "a", kind: "DEADLINE_3D" },
      { id: "n2", opportunityId: "b", kind: "DEADLINE_7D" },
      { id: "n3", opportunityId: "c", kind: "DEADLINE_OVERDUE" },
    ]);
    expect(diff).toEqual({ toCreate: [], toUpdate: [], toDeleteIds: [] });
  });
});
