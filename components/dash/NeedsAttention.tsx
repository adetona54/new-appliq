import Link from "next/link";
import type { AttentionRow } from "@/lib/dashboard";

// "Needs attention" — every non-ready document across active applications,
// grouped by label. The shared-document rows ("CV · shared across 3") are the
// quiet superpower: one effort unblocks several applications, and no folder
// view ever shows a student that.
export function NeedsAttention({ rows }: { rows: AttentionRow[] }) {
  const missingCount = rows.filter((r) => r.status === "MISSING").length;

  return (
    <div className="rounded-3xl border-[1.5px] border-ink bg-white/40 p-5">
      <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em]">
        <span className="text-ink">Needs attention</span>
        {rows.length > 0 && (
          <span
            className={`rounded-full border border-ink px-2 py-0.5 text-[10px] font-medium ${
              missingCount > 0 ? "bg-coral text-paper" : "bg-butter text-ink"
            }`}
          >
            {rows.length}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="font-serif text-lg italic text-ink/60">
          Nothing missing — everything you need is ready or underway.
        </p>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={`${r.opportunityId}-${r.label}`}>
              <Link
                href={`/opportunities/${r.opportunityId}`}
                className="flex min-h-11 items-center gap-2.5 border-b border-dashed border-ink/15 py-2 text-[13px] last:border-0 active:opacity-70"
              >
                <span
                  aria-hidden
                  className={`grid size-4 shrink-0 place-items-center rounded-[5px] border-[1.5px] border-ink text-[9px] font-bold ${
                    r.status === "MISSING" ? "bg-paper" : "bg-butter"
                  }`}
                >
                  {r.status === "MISSING" ? "·" : "◐"}
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block truncate font-medium">{r.label}</span>
                  <span
                    className={`block truncate font-mono text-[10px] uppercase tracking-[0.04em] ${
                      r.sharedAcross ? "text-coral" : "text-muted-ink"
                    }`}
                  >
                    {r.sharedAcross
                      ? `shared across ${r.sharedAcross} applications`
                      : r.organization ?? "application"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
