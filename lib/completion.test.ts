import { describe, it, expect } from "vitest";
import { computeCompletion } from "./completion";

describe("computeCompletion", () => {
  it("treats an empty checklist as 0% ready (no divide-by-zero, no flattery)", () => {
    expect(computeCompletion([])).toEqual({
      ready: 0,
      inProgress: 0,
      missing: 0,
      total: 0,
      percent: 0,
    });
  });

  it("counts each state and derives percent from READY only", () => {
    const result = computeCompletion([
      { status: "READY" },
      { status: "READY" },
      { status: "IN_PROGRESS" },
      { status: "MISSING" },
    ]);
    expect(result).toEqual({
      ready: 2,
      inProgress: 1,
      missing: 1,
      total: 4,
      percent: 50,
    });
  });

  it("does not count IN_PROGRESS toward readiness", () => {
    expect(computeCompletion([{ status: "IN_PROGRESS" }]).percent).toBe(0);
  });

  it("reports 100% only when every material is READY", () => {
    expect(
      computeCompletion([{ status: "READY" }, { status: "READY" }]).percent,
    ).toBe(100);
  });

  it("rounds to a whole percent", () => {
    // 1 of 3 ready = 33.33% → 33
    expect(
      computeCompletion([
        { status: "READY" },
        { status: "MISSING" },
        { status: "MISSING" },
      ]).percent,
    ).toBe(33);
  });
});
