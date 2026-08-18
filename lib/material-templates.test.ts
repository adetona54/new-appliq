import { describe, it, expect } from "vitest";
import { OpportunityType } from "@prisma/client";
import { templatesFor, defaultLabelsFor, kindForLabel } from "./material-templates";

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

describe("kindForLabel", () => {
  it("classifies curated template labels from the template set, not keywords", () => {
    expect(kindForLabel("Recommendation letter")).toBe("RECOMMENDATION");
    expect(kindForLabel("Referee contacts")).toBe("RECOMMENDATION");
    expect(kindForLabel("Supervisor endorsement")).toBe("RECOMMENDATION");
    expect(kindForLabel("Institutional support letter")).toBe("RECOMMENDATION");
    expect(kindForLabel("Personal statement")).toBe("DOCUMENT");
    expect(kindForLabel("Academic transcript")).toBe("DOCUMENT");
  });

  it("is case- and whitespace-insensitive", () => {
    expect(kindForLabel("  RECOMMENDATION LETTER  ")).toBe("RECOMMENDATION");
  });

  it("catches free-form labels of the kind Pillar 6 extracts", () => {
    expect(kindForLabel("Two letters of recommendation")).toBe("RECOMMENDATION");
    expect(kindForLabel("Academic referees (2)")).toBe("RECOMMENDATION");
    expect(kindForLabel("Reference letter from your employer")).toBe("RECOMMENDATION");
  });

  it("does not mistake documents the student writes for letters", () => {
    // "Motivation letter" and "Cover letter" are written by the applicant —
    // the keyword list must not fire on the bare word "letter".
    expect(kindForLabel("Motivation letter")).toBe("DOCUMENT");
    expect(kindForLabel("Cover letter")).toBe("DOCUMENT");
    expect(kindForLabel("Letter to the selection committee")).toBe("DOCUMENT");
  });

  it("every template marked RECOMMENDATION round-trips through the lookup", () => {
    for (const type of ALL_TYPES) {
      for (const t of templatesFor(type)) {
        expect(kindForLabel(t.label)).toBe(t.kind ?? "DOCUMENT");
      }
    }
  });
});
