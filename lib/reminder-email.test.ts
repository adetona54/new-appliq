import { describe, it, expect } from "vitest";
import { subjectLine, countdownPhrase } from "./reminder-email";

// Pillar 3 — the copy in a reminder is the whole product surface for that
// email. These cover the subject/body agreement, not the send path (which
// needs Resend); the dispatcher's staleness guard is covered in reminders.test.ts.

describe("countdownPhrase", () => {
  it("describes each future window", () => {
    expect(countdownPhrase(7)).toBe("due in 7 days");
    expect(countdownPhrase(3)).toBe("due in 3 days");
    expect(countdownPhrase(1)).toBe("due tomorrow");
    expect(countdownPhrase(0)).toBe("due today");
  });

  it("pluralizes overdue days correctly", () => {
    expect(countdownPhrase(-1)).toBe("overdue by 1 day");
    expect(countdownPhrase(-11)).toBe("overdue by 11 days");
  });
});

describe("subjectLine", () => {
  it("counts down the future windows", () => {
    expect(subjectLine("Chevening", 7)).toBe("⏰ Chevening — 7 days left");
    expect(subjectLine("Chevening", 1)).toBe("⏰ Chevening — due tomorrow");
    expect(subjectLine("Chevening", 0)).toBe("⏰ Chevening — due today");
  });

  // The regression: the subject read "due today" for every days <= 0 while the
  // body rendered "overdue by 11 days" from countdownPhrase — one email
  // contradicting itself, on the exact screen a stressed applicant trusts most.
  it("never claims an overdue deadline is due today", () => {
    const subject = subjectLine("Mastercard Foundation", -11);
    expect(subject).not.toContain("due today");
    expect(subject).toBe("⏰ Mastercard Foundation — overdue by 11 days");
  });

  // The subject and body word the countdown differently on purpose ("3 days
  // left" vs "due in 3 days"), so the invariant is non-contradiction, not
  // string equality: only one of them may ever claim the deadline is today.
  it("never contradicts the body about whether the deadline has passed", () => {
    for (const days of [-11, -1, 0, 1, 3, 7, 14]) {
      const subjectSaysToday = subjectLine("X", days).includes("due today");
      const bodySaysToday = countdownPhrase(days) === "due today";
      expect(subjectSaysToday).toBe(bodySaysToday);
    }
  });
});
