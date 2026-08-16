// Throwaway labelling helper v2: sentences with any date-ish pattern (month names,
// numeric d/m/y, ordinals) OR deadline keywords; plus og:description for context.
import { readFileSync } from "node:fs";
const DATEY = /([0-9]{1,2}(st|nd|rd|th)?[ ]+(of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[ ]+[0-9]{1,2}([ ,]+[0-9]{4})?|[0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i;
const KEY = /(deadline|clos|apply|application|due|intake|round|window|open)/i;
for (const f of process.argv.slice(2)) {
  const raw = readFileSync(f, "utf8").slice(0, 2_000_000);
  const og = raw.match(/<meta[^>]+(?:property|name)=["']og:description["'][^>]*>/i)?.[0]?.match(/content=["']([^"']*)["']/i)?.[1] ?? null;
  let html = raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
  console.log(`\n########## ${f}`);
  if (og) console.log("  og: " + og.slice(0, 200));
  const seen = new Set(); let n = 0;
  for (const s of html.split(/(?<=[.!?])\s+/)) {
    const t = s.trim();
    if (t.length < 15 || t.length > 400 || seen.has(t)) continue;
    if (DATEY.test(t) && KEY.test(t)) { seen.add(t); console.log("  • " + t); if (++n >= 12) break; }
  }
  if (n === 0) console.log("  (nothing datey)");
}
