// Throwaway labelling helper: strips tags and prints sentences that mention
// deadlines/closing/application windows. node peek.mjs <file> [file...]
import { readFileSync } from "node:fs";
const KEYS = /(deadline|close[sd]?|closing|apply by|applications? (open|close|are open)|due|submit(ed)? by|intake|round|opens? on|by [0-9]{1,2} |[0-9]{1,2} (january|february|march|april|may|june|july|august|september|october|november|december))/i;
const MONTHS = /(january|february|march|april|may|june|july|august|september|october|november|december)/i;
for (const f of process.argv.slice(2)) {
  let html = readFileSync(f, "utf8").slice(0, 2_000_000);
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
  console.log(`\n########## ${f}`);
  const sentences = html.split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/);
  const seen = new Set();
  for (const s of sentences) {
    const t = s.trim();
    if (t.length < 12 || t.length > 400) continue;
    if (KEYS.test(t) && MONTHS.test(t) && !seen.has(t)) {
      seen.add(t);
      console.log("  • " + t);
      if (seen.size > 14) break;
    }
  }
  if (seen.size === 0) console.log("  (no month-bearing deadline sentence found)");
}
