import { describe, it, expect } from "vitest";
import { OpportunityType } from "@prisma/client";
import { templatesFor, defaultLabelsFor } from "./material-templates";

const ALL_TYPES = Object.values(OpportunityType);

describe("templatesFor", () => {
  // Guards the enum/template pairing: adding a type to schema.prisma without a
  // template here would otherwise ship an empty first checklist for it.
  it("covers every OpportunityType with a non-empty set", () => {
    for (const type of ALL_TYPES) {
      expect(templatesFor(type).length).toBeGreaterThan(0);
    }
  });

  it("has no duplicate labels within a type", () => {
    for (const type of ALL_TYPES) {
      const labels = templatesFor(type).map((t) => t.label);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });

  it("falls back rather than returning undefined for an unknown type", () => {
    const bogus = "NOT_A_TYPE" as OpportunityType;
    expect(templatesFor(bogus).length).toBeGreaterThan(0);
  });
});

describe("defaultLabelsFor", () => {
  it("pre-ticks at least one and never all-but-none", () => {
    for (const type of ALL_TYPES) {
      const defaults = defaultLabelsFor(type);
      expect(defaults.length).toBeGreaterThan(0);
      expect(defaults.length).toBeLessThanOrEqual(templatesFor(type).length);
    }
  });

  it("returns labels that exist in the type's template set", () => {
    for (const type of ALL_TYPES) {
      const labels = new Set(templatesFor(type).map((t) => t.label));
      for (const d of defaultLabelsFor(type)) expect(labels.has(d)).toBe(true);
    }
  });
});
