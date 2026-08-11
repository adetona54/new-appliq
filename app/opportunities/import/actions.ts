"use server";

import { getCurrentUser } from "@/lib/current-user";
import { extractFromUrl, type ExtractedOpportunity } from "@/lib/link-extract";

// Pillar 6 (Add by Link) — first slice. This action ONLY reads a page and hands
// fields back for the user to confirm; it never writes an Opportunity. Creation
// still goes through the normal form + createOpportunity, so an extraction
// mistake can't silently become a wrong deadline in someone's tracker.

export type ImportState = {
  error?: string;
  data?: ExtractedOpportunity;
};

export async function importFromLink(
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  // Gate on a session: this action makes an outbound request on the server's
  // behalf, so it should not be reachable by anonymous callers.
  await getCurrentUser();

  const url = String(formData.get("url") ?? "").trim();
  if (!url) return { error: "Paste a link first." };

  const result = await extractFromUrl(url);
  if (!result.ok) return { error: result.reason };

  if (!result.data.title) {
    return { error: "We couldn't read anything useful from that page." };
  }

  return { data: result.data };
}
