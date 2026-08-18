import Link from "next/link";
import { Envelope } from "@phosphor-icons/react/ssr";
import {
  needsAction,
  recommenderStateLabel,
  type LetterRow,
  type RecommenderState,
} from "@/lib/recommenders";

// "Letters" — recommendation letters still outstanding, worst first.
//
// This is deliberately separate from "Needs attention". That list is documents
// the student can go and finish; this one is people they have to chase, and the
// only useful next action is social, not clerical. Collapsing the two hides the
// distinction that actually loses applications: a missing CV is an evening's
// work, a missing letter is a fortnight of somebody else's goodwill.
//
// Colour follows the shared urgency scale (CLAUDE.md §4) — coral for the states
// that are genuinely late, butter for the ones that are merely unstarted. No
// private colour language for letters.

const STATE_PILL: Record<RecommenderState, string> = {
  OVERDUE: "bg-coral text-paper",
  NUDGE: "bg-coral text-paper",
  UNASSIGNED: "bg-butter text-ink",
  NOT_ASKED: "bg-butter text-ink",
  WAITING: "bg-paper text-ink",
  RECEIVED: "bg-lime text-ink",
};

export function LetterWatch({ rows }: { rows: LetterRow[] }) {
  const actionable = rows.filter((r) => needsAction(r.state)).length;

  return (
    <div className="rounded-3xl border-[1.5px] border-ink bg-white/40 p-5">
      <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em]">
        <span className="flex items-center gap-1.5 text-ink">
          <Envelope size={14} weight="bold" aria-hidden />
          Letters
        </span>
        {rows.length > 0 && (
          <span
            className={`rounded-full border border-ink px-2 py-0.5 text-[10px] font-medium ${
              actionable > 0 ? "bg-coral text-paper" : "bg-butter text-ink"
            }`}
          >
            {rows.length}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="font-serif text-lg italic text-ink/60">
          No letters outstanding — nobody to chase this week.
        </p>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                href={`/opportunities/${r.opportunityId}`}
                className="flex min-h-11 items-start gap-2.5 border-b border-dashed border-ink/15 py-2.5 text-[13px] last:border-0 active:opacity-70"
              >
                <span
                  className={`mt-0.5 shrink-0 rounded-full border border-ink px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.05em] ${STATE_PILL[r.state]}`}
                >
                  {recommenderStateLabel(r.state)}
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block truncate font-medium">
                    {r.recommenderName ?? r.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-ink">
                    {r.description}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[10px] uppercase tracking-[0.04em] text-muted-ink">
                    {r.context}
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
