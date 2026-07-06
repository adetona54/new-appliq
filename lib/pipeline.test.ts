import { describe, it, expect } from "vitest";
import { groupByStage, STAGE_ORDER, type StageValue } from "./pipeline";

type Opp = { id: string; stage: StageValue };

describe("groupByStage", () => {
  it("always returns all five columns in pipeline order", () => {
    const cols = groupByStage<Opp>([]);
    expect(cols.map((c) => c.stage)).toEqual(STAGE_ORDER);
    expect(cols.every((c) => c.opportunities.length === 0)).toBe(true);
  });

  it("buckets each opportunity into its stage", () => {
    const opps: Opp[] = [
      { id: "a", stage: "SAVED" },
      { id: "b", stage: "APPLIED" },
      { id: "c", stage: "SAVED" },
      { id: "d", stage: "OFFER" },
    ];
    const byStage = Object.fromEntries(
      groupByStage(opps).map((c) => [c.stage, c.opportunities.map((o) => o.id)]),
    );
    expect(byStage.SAVED).toEqual(["a", "c"]);
    expect(byStage.APPLIED).toEqual(["b"]);
    expect(byStage.INTERVIEW).toEqual([]);
    expect(byStage.OFFER).toEqual(["d"]);
    expect(byStage.REJECTED).toEqual([]);
  });

  it("preserves input order within a column", () => {
    const opps: Opp[] = [
      { id: "x", stage: "APPLIED" },
      { id: "y", stage: "APPLIED" },
      { id: "z", stage: "APPLIED" },
    ];
    const applied = groupByStage(opps).find((c) => c.stage === "APPLIED");
    expect(applied?.opportunities.map((o) => o.id)).toEqual(["x", "y", "z"]);
  });
});
