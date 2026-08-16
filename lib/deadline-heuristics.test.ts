import { describe, expect, it } from "vitest";
import {
  classify,
  extractDeadlineFromText,
  extractMaterialsFromText,
} from "./deadline-heuristics";

// Labelling date frozen at fetch time — every expectation below is tied to it
// so year inference ("July 27" with no year) stays deterministic.
const NOW = new Date("2026-08-16T12:00:00Z");
const ctx = { now: NOW };

const single = (text: string) => extractDeadlineFromText(text, ctx);

describe("extractDeadlineFromText — deadline-bearing sentences", () => {
  it("reads a timezone- and weekday-qualified close (Mandela Rhodes)", () => {
    const r = single(
      "April: Applications close by the end of Wednesday, 14 April 2027 23:59 GMT+2. " +
        "July: You will be notified by mid-July whether or not you are through to Round Two.",
    );
    expect(r).toMatchObject({
      kind: "single",
      status: "usable",
      candidate: { isoDate: "2027-04-14", timeOfDay: "23:59 GMT+2" },
    });
  });

  it("ignores the notification round dates in the same timeline", () => {
    // Only the close sentence carries a full date; the rest must not surface.
    const r = single(
      "Applications for the Class of 2028 will open 9 March 2027. " +
        "Applications close by the end of Wednesday, 14 April 2027 23:59 GMT+2.",
    );
    expect(r).toMatchObject({ kind: "single", candidate: { isoDate: "2027-04-14" } });
  });

  it("infers the year for 'July 27 at 8pm PT' and marks it just-passed (YC)", () => {
    const r = single(
      "The deadline to apply on-time was July 27 at 8pm PT, but we are still accepting late applications.",
    );
    expect(r).toMatchObject({
      kind: "single",
      status: "passed",
      candidate: { isoDate: "2026-07-27", timeOfDay: "8pm PT" },
    });
  });

  it("does not confuse the decision date with the deadline (YC trap)", () => {
    const r = single(
      "The deadline to apply on-time was July 27 at 8pm PT. " +
        "If you applied before the deadline, you will get a decision by August 28.",
    );
    expect(r).toMatchObject({ kind: "single", candidate: { isoDate: "2026-07-27" } });
  });

  it("reads an 'opening X to Y' window and takes the END (Ghana local tertiary)", () => {
    const r = single(
      "The effective opening date for applications is Friday, April 10 th , 2026 to Friday May 15 th 2026.",
    );
    expect(r).toMatchObject({ kind: "single", candidate: { isoDate: "2026-05-15" } });
  });

  it("reads a labelled 'Application Deadline' block (Ghana–Serbia notice)", () => {
    const r = single(
      "Application Deadline All applications must be submitted on or before 26th June 2026. Mode of Application Interested applicants…",
    );
    expect(r).toMatchObject({ kind: "single", status: "passed", candidate: { isoDate: "2026-06-26" } });
  });

  it("keeps the Close date and drops the Open date in a key:value timeline (MEST)", () => {
    const r = single(
      "Applications Open: 19th May, 2026 Applications Close: 20th July, 2026 " +
        "In-person Group Challenge & Individual Interviews: Early October 2026 Contracts Issued: Mid-October 2026",
    );
    expect(r).toMatchObject({ kind: "single", candidate: { isoDate: "2026-07-20" } });
  });

  it("marks an ancient CLOSING DATE as stale instead of usable (AU trap)", () => {
    const r = single("CLOSING DATE: 30th April 2018 ​ The African Union Commission invites applications.");
    expect(r).toMatchObject({ kind: "single", status: "stale", candidate: { isoDate: "2018-04-30" } });
  });
});

describe("extractDeadlineFromText — traps must yield none", () => {
  it("ignores an opening date dressed as news (Swiss Excellence)", () => {
    const r = single(
      "Information on application deadlines and scholarship available by country of origin will be published here in August 2026. " +
        "Applications are open starting August 20, 2026.",
    );
    expect(r.kind).toBe("none");
  });

  it("ignores a fundraising walk window (Kenya Education Fund)", () => {
    const r = single(
      "From June 1 to August 30, 2026 - you have 3 months to complete your challenge, collect swags, and have fun!",
    );
    expect(r.kind).toBe("none");
  });

  it("ignores staff appointment dates in news (AIMS)", () => {
    const r = single(
      "Dr Cerene Rathilal will join AIMS South Africa as Academic Director on 1 December 2026.",
    );
    expect(r.kind).toBe("none");
  });

  it("ignores a policy-change date that mentions applications (Ashinaga)", () => {
    const r = single(
      "Starting from August 2024, we will no longer open applications for students in Anglophone countries.",
    );
    expect(r.kind).toBe("none");
  });

  it("ignores entry-to-university dates (Rhodes)", () => {
    const r = single(
      "Applications made this year are for entry to the University of Oxford in October 2027.",
    );
    expect(r.kind).toBe("none");
  });

  it("returns none for TBA phrasing (VLIR-UOS)", () => {
    const r = single(
      "The call for the 2027–2028 academic year is expected to open in mid-November 2026.",
    );
    expect(r.kind).toBe("none");
  });
});

describe("extractDeadlineFromText — multiple deadlines", () => {
  it("reports per-institution table dates as multiple, not a guess (PWASI)", () => {
    const tableText = [
      "LIST OF PARTICIPATING TERTIARY INSTITUTIONS OPENING CLOSING",
      "University of Ghana February 18, 2026 August 14, 2026",
      "Kwame Nkrumah University of Science and Technology April 2026 August, 2026",
      "University of Cape Coast March 2026 31 st July 2026",
      "University for Development Studies January 2026 September 2026",
    ].join(". ");
    const r = single(tableText);
    expect(r.kind).toBe("multiple");
    if (r.kind === "multiple") expect(r.candidates.length).toBeGreaterThanOrEqual(3);
  });

  it("returns multiple when two distinct real closes are stated (rounds)", () => {
    const r = single(
      "Round 1 closes 3 March 2026. Round 2 closes 14 June 2026.",
    );
    expect(r.kind).toBe("multiple");
  });
});

describe("classify", () => {
  it("splits usable / passed / stale around now and STALE_AFTER_DAYS", () => {
    expect(classify("2026-12-01", NOW)).toBe("usable");
    expect(classify("2026-07-27", NOW)).toBe("passed");
    expect(classify("2018-04-30", NOW)).toBe("stale");
  });
});

describe("extractMaterialsFromText", () => {
  it("collects documents from a 'must also submit' bullet block (Ghana–Serbia)", () => {
    const r = extractMaterialsFromText(
      "Applicants must also submit: Academic certificates and transcripts. " +
        "Passport biodata page. Curriculum Vitae (CV). Medical records and any other required documents.",
    );
    expect(r).toEqual(
      expect.arrayContaining([
        "Academic transcripts",
        "Academic certificates",
        "Passport",
        "CV",
        "Medical records",
      ]),
    );
  });

  it("collects upload requirements (Ghana local tertiary)", () => {
    const r = extractMaterialsFromText(
      "Complete the application form and upload academic transcripts, admission letters and academic certificate.",
    );
    expect(r).toEqual(expect.arrayContaining(["Academic transcripts", "Admission letter"]));
  });

  it("does not treat FAQ mentions as requirements (Mandela Rhodes passport FAQ)", () => {
    const r = extractMaterialsFromText(
      "What if I don't have the means to acquire a passport, can you assist me? " +
        "You will be required to provide proof of registration at the start of the year.",
    );
    expect(r).toEqual([]);
  });
});
