import { describe, expect, it } from "vitest";
import { formatDaysLeft } from "./format";

describe("formatDaysLeft", () => {
  it("phrases the dashboard row deadline", () => {
    expect(formatDaysLeft(null)).toBe("no date");
    expect(formatDaysLeft(-4)).toBe("4d overdue");
    expect(formatDaysLeft(0)).toBe("today");
    expect(formatDaysLeft(1)).toBe("tomorrow");
    expect(formatDaysLeft(5)).toBe("5 days");
    expect(formatDaysLeft(13)).toBe("13 days");
    expect(formatDaysLeft(14)).toBe("2 weeks");
    expect(formatDaysLeft(21)).toBe("3 weeks");
  });
});
