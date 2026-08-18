import { describe, it, expect } from "vitest";
import {
  buildAttention,
  buildCalendar,
  buildDashboard,
  isTerminal,
  type DashboardOpportunity,
} from "./dashboard";
import type { StageValue } from "./pipeline";
import type { MaterialStatusValue } from "./completion";

const NOW = new Date("2026-08-11T09:00:00Z");

function daysFrom(days: number): Date {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() + days);
  // Mid-day UTC keeps the date stable in the local timezone buildCalendar
  // reads with — 23:00 UTC would roll into the next day at UTC+1.
  d.setUTCHours(10, 0, 0, 0);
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

describe("DashboardSummary.active", () => {
  it("lists every active entry soonest-deadline first, undated last", () => {
    const d = buildDashboard(
      [
        opp({ deadline: daysFrom(20), materials: ["READY"] }),
        opp({ deadline: daysFrom(3), materials: ["MISSING"] }),
        opp({ deadline: null, materials: ["READY", "READY"] }),
        opp({ deadline: daysFrom(-2), stage: "REJECTED" as StageValue }), // terminal, excluded
      ],
      NOW,
    );
    expect(d.active.map((e) => e.daysLeft)).toEqual([3, 20, null]);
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

// ---------------------------------------------------------------------------
// Dashboard-redesign helpers
// ---------------------------------------------------------------------------

describe("buildCalendar", () => {
  it("lays out the current month Sunday-first with leading padding", () => {
    // 2026-08-01 is a Saturday → 6 padding cells before day 1.
    const cal = buildCalendar([], new Date("2026-08-11T09:00:00Z"));
    expect(cal.monthLabel).toBe("August 2026");
    expect(cal.cells[0].day).toBeNull();
    expect(cal.cells.filter((c) => c.day === null).length).toBe(6);
    expect(cal.cells.find((c) => c.day === 1)).toBeDefined();
    expect(cal.cells.find((c) => c.day === 31)).toBeDefined();
    // Aug 2026 has 31 days: 6 + 31 = 37 cells.
    expect(cal.cells.length).toBe(37);
  });

  it("marks today and urgency dots, hottest wins on shared days", () => {
    const cal = buildCalendar(
      [
        daysFrom(2),   // Aug 13 → hot
        daysFrom(10),  // Aug 21 → warm
        daysFrom(2),   // same day again, warm — hot must win
        daysFrom(40),  // September — out of month, ignored
        daysFrom(-3),  // past — ignored (attention list's job)
        null,
      ],
      NOW,
    );
    const today = cal.cells.find((c) => c.today);
    expect(today?.day).toBe(11);
    expect(cal.cells.find((c) => c.day === 13)?.urgency).toBe("hot");
    expect(cal.cells.find((c) => c.day === 21)?.urgency).toBe("warm");
    expect(cal.cells.find((c) => c.day === 8)?.urgency).toBeNull();
    // No September or past-date dots leaked in.
    expect(cal.cells.filter((c) => c.urgency).length).toBe(2);
  });
});

describe("buildAttention", () => {
  const src = (id: string, org: string, mats: [string, MaterialStatusValue][]) => ({
    id,
    organization: org,
    materials: mats.map(([label, status], i) => ({ id: `${id}-m${i}`, label, status })),
  });

  it("groups shared documents across applications into 'shared across N'", () => {
    const rows = buildAttention([
      src("a", "Chevening", [
        ["CV / résumé", "MISSING"],
        ["Personal statement", "IN_PROGRESS"],
      ]),
      src("b", "MEST", [["CV / résumé", "MISSING"]]),
    ]);
    const cv = rows.find((r) => r.label === "CV / résumé");
    expect(cv?.sharedAcross).toBe(2);
    expect(cv?.status).toBe("MISSING");
    const ps = rows.find((r) => r.label === "Personal statement");
    expect(ps?.sharedAcross).toBeNull();
    expect(ps?.status).toBe("IN_PROGRESS");
  });

  it("sorts missing before in-progress and caps the list", () => {
    const many = Array.from({ length: 9 }, (_, i) =>
      src(`s${i}`, `Org ${i}`, [[`Doc ${i}`, i % 2 ? "MISSING" : "IN_PROGRESS"]]),
    );
    const rows = buildAttention(many, 4);
    expect(rows.length).toBe(4);
    expect(rows[0].status).toBe("MISSING");
  });

  it("skips ready documents entirely", () => {
    expect(buildAttention([src("a", "Org", [["Transcript", "READY"]])])).toEqual([]);
  });

  it("excludes recommendation letters — buildLetterWatch owns those", () => {
    // Otherwise the same letter shows in both dashboard cards, and "chase your
    // professor" ends up filed under work the student can finish tonight.
    const rows = buildAttention([
      {
        id: "a",
        organization: "Chevening",
        materials: [
          { id: "m1", label: "Networking essay", status: "MISSING" },
          {
            id: "m2",
            label: "Reference letter — academic",
            status: "MISSING",
            kind: "RECOMMENDATION",
          },
        ],
      },
    ]);
    expect(rows.map((r) => r.label)).toEqual(["Networking essay"]);
  });

  it("still counts materials that carry no kind (plain documents)", () => {
    const rows = buildAttention([
      {
        id: "a",
        organization: "Org",
        materials: [{ id: "m1", label: "CV", status: "MISSING", kind: "DOCUMENT" }],
      },
    ]);
    expect(rows).toHaveLength(1);
  });
});
