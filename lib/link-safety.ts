import { lookup } from "node:dns/promises";

// SSRF guard for Pillar 6 (Add by Link). The server fetches a URL the user
// pasted, which without checks is a request forgery primitive: an attacker
// could point it at cloud metadata (169.254.169.254), a private service, or a
// loopback admin port and read the response back out of the prefilled form.
//
// Hostname checks alone are not enough — a public name can resolve to a private
// address (DNS rebinding), so we resolve first and validate the actual IP.

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

/** Strict dotted-quad. Anything else is not an IPv4 literal. */
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isBlockedV4(ip: string): boolean {
  const m = ip.match(IPV4);
  if (!m) return true; // unparseable — fail closed

  const [a, b] = m.slice(1, 3).map(Number);
  if (m.slice(1).some((o) => Number(o) > 255)) return true;

  if (a === 0) return true; // "this" network
  if (a === 10) return true; // private
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local, incl. cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // private
  if (a === 192 && b === 168) return true; // private
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
  if (a >= 224) return true; // multicast + reserved
  return false;
}

/**
 * Private, loopback, link-local and other non-routable ranges.
 *
 * v6 is tested before v4 because an IPv4-mapped address ("::ffff:8.8.8.8")
 * also splits into four dot-separated parts and would otherwise be treated as
 * a malformed v4 literal — blocked, but for the wrong reason, which would have
 * hidden the mapped-address handling entirely.
 */
export function isBlockedIp(ip: string): boolean {
  const addr = ip.trim().toLowerCase();

  if (addr.includes(":")) {
    if (addr === "::" || addr === "::1") return true; // unspecified, loopback
    if (addr.startsWith("fe80")) return true; // link-local
    if (addr.startsWith("fc") || addr.startsWith("fd")) return true; // unique-local
    // IPv4-mapped (::ffff:10.0.0.1) — judge the embedded v4 address.
    const mapped = addr.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
    if (mapped) return isBlockedV4(mapped[1]);
    return false;
  }

  return isBlockedV4(addr);
}

export type UrlCheck = { ok: true; url: URL } | { ok: false; reason: string };

/** Scheme and shape only — no DNS. Split out so it is testable offline. */
export function checkUrlShape(raw: string): UrlCheck {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "That doesn't look like a valid link." };
  }

  if (!ALLOWED_PROTOCOLS.has(url.protocol)) {
    return { ok: false, reason: "Only http and https links are supported." };
  }
  if (!url.hostname || url.hostname === "localhost") {
    return { ok: false, reason: "That link doesn't point anywhere public." };
  }
  return { ok: true, url };
}

/**
 * Full check: shape, then DNS resolution, then the resolved address. Call this
 * immediately before fetching, and re-check any redirect target — a redirect
 * to a private address bypasses a check done only on the original URL.
 */
export async function checkUrlSafe(raw: string): Promise<UrlCheck> {
  const shape = checkUrlShape(raw);
  if (!shape.ok) return shape;

  try {
    const results = await lookup(shape.url.hostname, { all: true });
    if (results.length === 0) {
      return { ok: false, reason: "We couldn't reach that link." };
    }
    // Every resolved address must be public: a name resolving to both a public
    // and a private address should not be fetchable at all.
    if (results.some((r) => isBlockedIp(r.address))) {
      return { ok: false, reason: "That link doesn't point anywhere public." };
    }
  } catch {
    return { ok: false, reason: "We couldn't reach that link." };
  }

  return shape;
}
