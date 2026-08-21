import { describe, it, expect, afterEach, vi } from "vitest";
import { resolveRecipient, escapeHtml, escapeAttr } from "./email";

// The recipient guard is the highest-consequence branch in the email layer:
// getting it wrong doesn't throw, it delivers every student's deadline reminder
// to somebody else's inbox and reports success. Pin it.

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
  vi.restoreAllMocks();
});

function env(vars: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

describe("resolveRecipient", () => {
  it("delivers to the real recipient when no override is set", () => {
    env({ REMINDER_TEST_RECIPIENT: undefined, NODE_ENV: "development" });
    expect(resolveRecipient("amina@unilag.edu.ng")).toBe("amina@unilag.edu.ng");
  });

  it("honours the override outside production — that is what it is for", () => {
    env({ REMINDER_TEST_RECIPIENT: "dev@appliq.app", NODE_ENV: "development" });
    expect(resolveRecipient("amina@unilag.edu.ng")).toBe("dev@appliq.app");
  });

  it("IGNORES the override in production and delivers to the real user", () => {
    env({ REMINDER_TEST_RECIPIENT: "dev@appliq.app", NODE_ENV: "production" });
    expect(resolveRecipient("amina@unilag.edu.ng")).toBe("amina@unilag.edu.ng");
  });

  it("complains loudly when the override is set in production", () => {
    // Silent correctness isn't enough here: whoever set the variable needs to
    // find out, and the logs are the only channel that reaches them.
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    env({ REMINDER_TEST_RECIPIENT: "dev@appliq.app", NODE_ENV: "production" });
    resolveRecipient("amina@unilag.edu.ng");
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0][0]).toMatch(/REMINDER_TEST_RECIPIENT.*production/i);
  });

  it("treats a whitespace-only override as unset", () => {
    env({ REMINDER_TEST_RECIPIENT: "   ", NODE_ENV: "development" });
    expect(resolveRecipient("amina@unilag.edu.ng")).toBe("amina@unilag.edu.ng");
  });

  it("trims a padded override rather than sending to an invalid address", () => {
    env({ REMINDER_TEST_RECIPIENT: "  dev@appliq.app  ", NODE_ENV: "development" });
    expect(resolveRecipient("amina@unilag.edu.ng")).toBe("dev@appliq.app");
  });

  it("reads env per call, so a late-injected variable still applies", () => {
    env({ REMINDER_TEST_RECIPIENT: undefined, NODE_ENV: "development" });
    expect(resolveRecipient("a@b.com")).toBe("a@b.com");
    env({ REMINDER_TEST_RECIPIENT: "dev@appliq.app" });
    expect(resolveRecipient("a@b.com")).toBe("dev@appliq.app");
  });
});

describe("escaping", () => {
  it("escapes HTML so a programme title can't inject markup into an email", () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      "&lt;script&gt;alert(\"x\")&lt;/script&gt;",
    );
  });

  it("escapes quotes for attribute contexts", () => {
    expect(escapeAttr('a" onload="evil()')).toBe("a&quot; onload=&quot;evil()");
  });
});
