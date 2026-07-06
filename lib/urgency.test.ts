import { describe, it, expect } from "vitest";
import { getUrgency, daysUntil } from "./urgency";

const NOW = new Date("2026-07-06T09:00:00Z");

function inDays(days: number, hour = 12): Date {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
}

describe("getUrgency", () => {
  it("returns null when there is no deadline", () => {
    expect(getUrgency(null, NOW)).toBeNull();
    expect(getUrgency(undefined, NOW)).toBeNull();
  });

  it("returns null for an unparseable date string", () => {
    expect(getUrgency("not-a-date", NOW)).toBeNull();
  });

  it("is hot at and within 7 days out", () => {
    expect(getUrgency(inDays(0), NOW)).toBe("hot");
    expect(getUrgency(inDays(3), NOW)).toBe("hot");
    expect(getUrgency(inDays(7), NOW)).toBe("hot");
  });

  it("treats an overdue deadline as hot", () => {
    expect(getUrgency(inDays(-2), NOW)).toBe("hot");
  });

  it("is warm just past 7 days and up to 14 days out", () => {
    expect(getUrgency(inDays(8), NOW)).toBe("warm");
    expect(getUrgency(inDays(14), NOW)).toBe("warm");
  });

  it("is cool beyond 14 days out", () => {
    expect(getUrgency(inDays(15), NOW)).toBe("cool");
    expect(getUrgency(inDays(60), NOW)).toBe("cool");
  });

  it("accepts a date string", () => {
    expect(getUrgency("2026-07-10T12:00:00Z", NOW)).toBe("hot");
  });
});

describe("daysUntil", () => {
  it("uses calendar days: a deadline later the same date is 0 ('today')", () => {
    const laterToday = new Date(NOW);
    laterToday.setUTCHours(23, 0, 0, 0);
    expect(daysUntil(laterToday, NOW)).toBe(0);
  });

  it("is negative for past deadlines", () => {
    expect(daysUntil(inDays(-3), NOW)).toBeLessThan(0);
  });
});
