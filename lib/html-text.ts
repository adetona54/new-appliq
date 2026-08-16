// Shared HTML → readable-text extraction for Pillar 6.
//
// One implementation used by BOTH the runtime extractor (lib/link-extract.ts)
// and the spike harness (scripts/spike-run.ts), so what gets measured is
// byte-for-byte what production sees. Mirrors the runtime 512KB read cap.

export const MAX_HTML_BYTES = 512 * 1024;

export function htmlToText(html: string): string {
  return html
    .slice(0, MAX_HTML_BYTES)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Block-level tags become sentence boundaries; table cells become spaces
    // (a pipe would corrupt date phrases like "31 st | July").
    .replace(/<\/(p|div|li|tr|h[1-6]|section|article|table|thead|tbody)>/gi, ". ")
    .replace(/<(br|hr)\s*\/?>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&ldquo;|&rdquo;|&lsquo;|&rsquo;/gi, '"')
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&hellip;/gi, "…")
    .replace(/&#8203;|\u200b/g, "") // zero-width spaces glue fake words together
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\.\s*/g, ". ")
    .trim();
}
