import { describe, it, expect } from "vitest";
import { OpportunityType } from "@prisma/client";
import { parseOpportunityHtml, guessType } from "./link-extract";

// Parsing only — extractFromUrl does network I/O and is not covered here.

const URL = "https://www.chevening.org/scholarship/nigeria/";

describe("parseOpportunityHtml", () => {
  it("prefers OpenGraph over <title>", () => {
    // <title> is written for browser tabs and usually carries site boilerplate.
    const html = `
      <title>Chevening Scholarships | Apply now | Chevening</title>
      <meta property="og:title" content="Chevening Scholarships">
      <meta property="og:site_name" content="Chevening">
    `;
    const out = parseOpportunityHtml(html, URL);
    expect(out.title).toBe("Chevening Scholarships");
    expect(out.organization).toBe("Chevening");
  });

  it("falls back to <title> when there is no OpenGraph", () => {
    const out = parseOpportunityHtml("<title>Rhodes Scholarship 2027</title>", URL);
    expect(out.title).toBe("Rhodes Scholarship 2027");
  });

  it("derives an organization from the host when og:site_name is absent", () => {
    const out = parseOpportunityHtml("<title>Apply</title>", URL);
    expect(out.organization).toBe("Chevening");
  });

  it("decodes HTML entities", () => {
    const html = `<meta property="og:title" content="Master&#39;s Scholarships &amp; Grants">`;
    expect(parseOpportunityHtml(html, URL).title).toBe(
      "Master's Scholarships & Grants",
    );
  });

  it("collapses whitespace in a multi-line title", () => {
    const out = parseOpportunityHtml("<title>\n  Rhodes\n  Scholarship\n</title>", URL);
    expect(out.title).toBe("Rhodes Scholarship");
  });

  it("reads meta regardless of attribute order", () => {
    const html = `<meta content="Mastercard Foundation" property="og:site_name">`;
    expect(parseOpportunityHtml(html, URL).organization).toBe(
      "Mastercard Foundation",
    );
  });

  it("returns nulls rather than throwing on empty input", () => {
    const out = parseOpportunityHtml("", URL);
    expect(out.title).toBeNull();
    expect(out.description).toBeNull();
    expect(out.url).toBe(URL);
  });
});

describe("guessType", () => {
  it("recognises the common programme words", () => {
    expect(guessType("Chevening Scholarship 2027")).toBe(OpportunityType.SCHOLARSHIP);
    expect(guessType("Mandela Rhodes Fellowship")).toBe(OpportunityType.FELLOWSHIP);
    expect(guessType("Summer internship in Nairobi")).toBe(OpportunityType.INTERNSHIP);
    expect(guessType("Y Combinator accelerator")).toBe(OpportunityType.ACCELERATOR);
    expect(guessType("48-hour hackathon")).toBe(OpportunityType.HACKATHON);
    expect(guessType("Research grant / funding call")).toBe(OpportunityType.GRANT);
  });

  it("prefers the more specific match when words co-occur", () => {
    // A hackathon page that also says "grant" is still a hackathon.
    expect(guessType("Hackathon with a $5,000 grant prize")).toBe(
      OpportunityType.HACKATHON,
    );
  });

  // Caught by testing against the real Chevening page, whose <title> is
  // "Scholarships | Chevening" — a singular-only \bscholarship\b missed it.
  it("matches plural page titles", () => {
    expect(guessType("Scholarships | Chevening")).toBe(OpportunityType.SCHOLARSHIP);
    expect(guessType("Fellowships for African researchers")).toBe(
      OpportunityType.FELLOWSHIP,
    );
    expect(guessType("Internships 2027")).toBe(OpportunityType.INTERNSHIP);
    expect(guessType("Research grants")).toBe(OpportunityType.GRANT);
    expect(guessType("Hackathons near you")).toBe(OpportunityType.HACKATHON);
  });

  it("returns null rather than guessing wildly", () => {
    expect(guessType("Welcome to our homepage")).toBeNull();
    expect(guessType("")).toBeNull();
  });
});
