import { describe, it, expect } from "vitest";
import { buildDashboard, isTerminal, type DashboardOpportunity } from "./dashboard";
import type { StageValue } from "./pipeline";
import type { MaterialStatusValue } from "./completion";

const NOW = new Date("2026-08-11T09:00:00Z");

function daysFrom(days: number): Date {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(23, 0, 0, 0);
  return d;
}

let seq = 0;
function opp(
  over: Partial<DashboardOpportunity> & { materials?: MaterialStatusValue[] } = {},
): DashboardOpportunity {
  const { materials = [], ...rest } = over;
  return {
    id: `o${seq++}`,
    title: "Chevening Scholarship",
    organization: "UK Government",
    deadline: null,
    stage: "SAVED" as StageValue,
    requiredMaterials: materials.map((status) => ({ status })),
    ...rest,
  };
}

describe("isTerminal", () => {
  it("treats only OFFER and REJECTED as finished", () => {
    expect(isTerminal("OFFER")).toBe(true);
    expect(isTerminal("REJECTED")).toBe(true);
    expect(isTerminal("SAVED")).toBe(false);
    expect(isTerminal("APPLIED")).toBe(false);
    expect(isTerminal("INTERVIEW")).toBe(false);
  });
});

describe("buildDashboard", () => {
  it("returns a usable empty shape with no opportunities", () => {
    const d = buildDashboard([], NOW);
    expect(d).toMatchObject({
      activeCount: 0,
      dueThisWeek: 0,
      overdue: 0,
      averageReadiness: 0,
      mostUrgent: null,
    });
    expect(d.upcoming).toEqual([]);
  });

  it("excludes terminal stages from active counts and readiness", () => {
    const d = buildDashboard(
      [
        opp({ stage: "SAVED", materials: ["READY", "MISSING"] }), // 50%
        opp({ stage: "OFFER", materials: ["READY", "READY"] }), // 100%, terminal
        opp({ stage: "REJECTED", materials: ["MISSING"] }), // 0%, terminal
      ],
      NOW,
    );
    expect(d.activeCount).toBe(1);
    expect(d.offers).toBe(1);
    // Only the active 50% counts — the terminal 100%/0% must not skew it.
    expect(d.averageReadiness).toBe(50);
  });

  it("counts documents across every opportunity, including terminal ones", () => {
    // Work already done shouldn't appear to vanish when an application resolves.
    const d = buildDashboard(
      [
        opp({ stage: "SAVED", materials: ["READY", "MISSING"] }),
        opp({ stage: "OFFER", materials: ["READY", "READY"] }),
      ],
      NOW,
    );
    expect(d.documentsReady).toBe(3);
    expect(d.documentsTotal).toBe(4);
  });

  it("separates due-this-week from overdue", () => {
    const d = buildDashboard(
      [
        opp({ deadline: daysFrom(-3) }), // overdue
        opp({ deadline: daysFrom(0) }), // today — counts as this week
        opp({ deadline: daysFrom(3) }), // mid-week
        opp({ deadline: daysFrom(7) }), // boundary — inclusive
        opp({ deadline: daysFrom(8) }), // outside the week
      ],
      NOW,
    );
    expect(d.overdue).toBe(1);
    expect(d.dueThisWeek).toBe(3);
  });

  it("ranks the most overdue ahead of the soonest upcoming", () => {
    const d = buildDashboard(
      [
        opp({ title: "Soon", deadline: daysFrom(2) }),
        opp({ title: "Late", deadline: daysFrom(-5) }),
      ],
      NOW,
    );
    expect(d.mostUrgent?.title).toBe("Late");
  });

  it("ignores terminal and undated opportunities when picking most urgent", () => {
    const d = buildDashboard(
      [
        opp({ title: "Won", stage: "OFFER", deadline: daysFrom(-9) }),
        opp({ title: "Undated", deadline: null }),
        opp({ title: "Real", deadline: daysFrom(4) }),
      ],
      NOW,
    );
    expect(d.mostUrgent?.title).toBe("Real");
  });

  it("caps the upcoming list without capping the counts", () => {
    const many = Array.from({ length: 9 }, (_, i) =>
      opp({ deadline: daysFrom(i + 1) }),
    );
    const d = buildDashboard(many, NOW, 5);
    expect(d.upcoming).toHaveLength(5);
    // Headline numbers still reflect all 9 — a capped list must not silently
    // shrink the stats above it.
    expect(d.activeCount).toBe(9);
    expect(d.dueThisWeek).toBe(7);
  });

  it("reuses completion math rather than re-deriving readiness", () => {
    const d = buildDashboard(
      [opp({ materials: ["READY", "READY", "IN_PROGRESS", "MISSING"] })],
      NOW,
    );
    expect(d.upcoming).toEqual([]); // undated
    expect(d.averageReadiness).toBe(50); // 2 of 4 READY
  });
});
