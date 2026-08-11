import { describe, it, expect } from "vitest";
import { isBlockedIp, checkUrlShape } from "./link-safety";

// SSRF guard. These are the cases that turn "paste a link" into a way to read
// internal services, so they're worth asserting explicitly.

describe("isBlockedIp", () => {
  it("blocks loopback, private and link-local v4", () => {
    for (const ip of [
      "127.0.0.1",
      "10.0.0.5",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "0.0.0.0",
      "100.64.0.1",
    ]) {
      expect(isBlockedIp(ip), ip).toBe(true);
    }
  });

  it("blocks the cloud metadata address", () => {
    // The single most valuable SSRF target on any cloud host.
    expect(isBlockedIp("169.254.169.254")).toBe(true);
  });

  it("allows ordinary public v4", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "192.169.0.1"]) {
      expect(isBlockedIp(ip), ip).toBe(false);
    }
  });

  it("blocks loopback, link-local and unique-local v6", () => {
    for (const ip of ["::1", "::", "fe80::1", "fd00::1", "fc00::1"]) {
      expect(isBlockedIp(ip), ip).toBe(true);
    }
  });

  it("sees through IPv4-mapped v6 addresses", () => {
    // ::ffff:127.0.0.1 is loopback wearing a v6 costume.
    expect(isBlockedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isBlockedIp("::ffff:10.0.0.1")).toBe(true);
    expect(isBlockedIp("::ffff:8.8.8.8")).toBe(false);
  });
});

describe("checkUrlShape", () => {
  it("accepts ordinary http(s) links", () => {
    expect(checkUrlShape("https://www.chevening.org/scholarship/").ok).toBe(true);
    expect(checkUrlShape("http://example.org/apply").ok).toBe(true);
  });

  it("rejects non-http schemes", () => {
    // file: would read the server's disk; javascript:/data: are nonsense here.
    for (const raw of [
      "file:///etc/passwd",
      "javascript:alert(1)",
      "data:text/html,<h1>x",
      "ftp://example.org/x",
    ]) {
      expect(checkUrlShape(raw).ok, raw).toBe(false);
    }
  });

  it("rejects localhost by name", () => {
    expect(checkUrlShape("http://localhost:3000/admin").ok).toBe(false);
  });

  it("rejects malformed input", () => {
    for (const raw of ["", "not a url", "://missing-scheme"]) {
      expect(checkUrlShape(raw).ok, raw).toBe(false);
    }
  });

  it("tolerates surrounding whitespace from a paste", () => {
    expect(checkUrlShape("  https://example.org/apply  ").ok).toBe(true);
  });
});
