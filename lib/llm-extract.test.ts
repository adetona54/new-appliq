import { describe, expect, it } from "vitest";
import { anchorLlmResult, llmConfigFromEnv, llmExtract, type RawLlmExtraction } from "./llm-extract";

const NOW = new Date("2026-08-16T12:00:00Z");

const PAGE =
  "Applications close by the end of Wednesday, 14 April 2027 23:59 GMT+2. " +
  "Applicants must also submit: Academic transcripts. Passport biodata page.";

describe("llmConfigFromEnv", () => {
  it("is null unless all three vars are set", () => {
    expect(llmConfigFromEnv({})).toBeNull();
    expect(
      llmConfigFromEnv({ EXTRACTION_LLM_BASE_URL: "https://api.openai.com/v1", EXTRACTION_LLM_API_KEY: "k" }),
    ).toBeNull();
    expect(
      llmConfigFromEnv({
        EXTRACTION_LLM_BASE_URL: "https://api.openai.com/v1/",
        EXTRACTION_LLM_API_KEY: "k",
        EXTRACTION_LLM_MODEL: "gpt-4o-mini",
      }),
    ).toMatchObject({ baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" });
  });
});

describe("anchorLlmResult — the hallucination guard", () => {
  it("accepts a deadline whose evidence is on the page and parses to the same day", () => {
    const raw: RawLlmExtraction = {
      deadline: {
        isoDate: "2027-04-14",
        timeOfDay: "23:59 GMT+2",
        evidence: "Applications close by the end of Wednesday, 14 April 2027 23:59 GMT+2.",
      },
      materials: ["Academic transcripts", "Passport"],
    };
    const r = anchorLlmResult(raw, PAGE, NOW);
    expect(r.deadline).toMatchObject({
      kind: "single",
      status: "usable",
      candidate: { isoDate: "2027-04-14" },
    });
    expect(r.materials).toEqual(["Academic transcripts", "Passport"]);
  });

  it("rejects a date with no real evidence on the page (hallucination)", () => {
    const raw: RawLlmExtraction = {
      deadline: {
        isoDate: "2026-11-03",
        evidence: "Applications must be submitted by 3 November 2026.", // not on the page
      },
    };
    expect(anchorLlmResult(raw, PAGE, NOW).deadline.kind).toBe("none");
  });

  it("rejects evidence that exists but parses to a different day (date mismatch)", () => {
    const raw: RawLlmExtraction = {
      deadline: {
        isoDate: "2027-04-15", // off by one vs the quoted sentence
        evidence: "Applications close by the end of Wednesday, 14 April 2027 23:59 GMT+2.",
      },
    };
    expect(anchorLlmResult(raw, PAGE, NOW).deadline.kind).toBe("none");
  });

  it("keeps candidates as multiple when the page has several closes", () => {
    const multi = "Round 1 closes 3 March 2026. Round 2 closes 14 June 2026.";
    const raw: RawLlmExtraction = {
      deadlineCandidates: [
        { isoDate: "2026-03-03", evidence: "Round 1 closes 3 March 2026." },
        { isoDate: "2026-06-14", evidence: "Round 2 closes 14 June 2026." },
      ],
    };
    const r = anchorLlmResult(raw, multi, NOW);
    expect(r.deadline.kind).toBe("multiple");
  });

  it("marks a long-past anchored date as stale, never usable", () => {
    const stalePage = "CLOSING DATE: 30th April 2018.";
    const raw: RawLlmExtraction = {
      deadline: { isoDate: "2018-04-30", evidence: "CLOSING DATE: 30th April 2018." },
    };
    const r = anchorLlmResult(raw, stalePage, NOW);
    expect(r.deadline).toMatchObject({ kind: "single", status: "stale" });
  });

  it("drops junk materials", () => {
    const raw = { materials: ["ok document", "", "x", 42 as unknown as string] } as RawLlmExtraction;
    expect(anchorLlmResult(raw, PAGE, NOW).materials).toEqual(["ok document"]);
  });
});

describe("llmExtract", () => {
  const cfg = { baseUrl: "https://llm.example/v1", apiKey: "k", model: "m" };

  it("parses a JSON content response", async () => {
    const fake = (async () =>
      ({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify({ deadline: null, saysTba: true }) } }],
        }),
      }) as unknown as Response) as unknown as typeof fetch;
    const r = await llmExtract("text", "https://x", cfg, fake);
    expect(r).toEqual({ ok: true, raw: { deadline: null, saysTba: true } });
  });

  it("returns a reason on HTTP error without throwing", async () => {
    const fake = (async () => ({ ok: false, status: 429 }) as unknown as Response) as unknown as typeof fetch;
    const r = await llmExtract("text", "https://x", cfg, fake);
    expect(r).toEqual({ ok: false, reason: "LLM endpoint returned 429" });
  });

  it("never passes the page a URL-fetching affordance: URL only appears as context in the user message body", async () => {
    let seenBody = "";
    const fake = (async (_url: string, init?: RequestInit) => {
      seenBody = String(init?.body);
      return { ok: true, json: async () => ({ choices: [{ message: { content: "{}" } }] }) } as unknown as Response;
    }) as unknown as typeof fetch;
    await llmExtract("page text", "https://page.example", cfg, fake);
    expect(seenBody).toContain("context only");
    expect(seenBody).toContain("https://page.example");
  });
});
