import { STAGE_META } from "@/components/StagePill";
import type { StageValue } from "@/lib/pipeline";

// Where the applications actually are — the pipeline as magnitudes rather than
// as a board you have to scan.
//
// Encoding: stage is ORDINAL (Saved → Applied → Interview → Offer), so the bars
// take a sequential single-hue ramp that deepens along the pipeline. The colour
// tracks the stage's position, never its count — shading bars darker-where-
// bigger would be a value-ramp on categories, which reads as meaning and isn't.
// One measure, one series, so there is no legend: every bar is directly
// labelled with its own stage name and value, which is also why no value here
// is gated behind a hover.
//
// Rejected is separated below the rule and rendered achromatic: it is the
// pipeline's exit, not a fifth stage competing for attention.

const FUNNEL: StageValue[] = ["SAVED", "APPLIED", "INTERVIEW", "OFFER"];

const RAMP: Record<string, string> = {
  SAVED: "bg-funnel-1",
  APPLIED: "bg-funnel-2",
  INTERVIEW: "bg-funnel-3",
  OFFER: "bg-funnel-4",
  REJECTED: "bg-funnel-out",
};

function Row({
  stage,
  count,
  max,
}: {
  stage: StageValue;
  count: number;
  max: number;
}) {
  const label = STAGE_META[stage].label;
  // Zero still shows a sliver of track so the row reads as "none here" rather
  // than as a missing row.
  const pct = max === 0 ? 0 : Math.round((count / max) * 100);

  return (
    <div
      className="group relative grid grid-cols-[5.5rem_1fr_1.75rem] items-center gap-2.5 py-1"
      tabIndex={0}
      aria-label={`${label}: ${count} ${count === 1 ? "application" : "applications"}`}
    >
      <span className="truncate font-label text-[11px] uppercase tracking-[0.08em] text-muted-ink">
        {label}
      </span>

      {/* Track is one step off the surface — recessive, hairline-quiet. */}
      <span className="relative block h-5 rounded-[3px] bg-ink/[0.06]">
        <span
          // Square at the baseline, 4px rounded at the data end.
          className={`absolute inset-y-0 left-0 rounded-r-[4px] transition-[filter] group-hover:brightness-95 ${RAMP[stage]}`}
          style={{ width: `${pct}%` }}
        />
      </span>

      {/* Value at the tip. Text wears a text token, never the mark's colour. */}
      <span className="text-right text-sm font-medium tabular-nums text-ink">
        {count}
      </span>
    </div>
  );
}

export function PipelineFunnel({
  rows,
}: {
  rows: { stage: StageValue; count: number }[];
}) {
  const byStage = new Map(rows.map((r) => [r.stage, r.count]));
  const funnelRows = FUNNEL.map((s) => ({ stage: s, count: byStage.get(s) ?? 0 }));
  const rejected = byStage.get("REJECTED") ?? 0;

  // Scale to the funnel only: one long-dead Rejected column shouldn't flatten
  // every live stage into an unreadable stub.
  const max = Math.max(1, ...funnelRows.map((r) => r.count));
  const total = funnelRows.reduce((s, r) => s + r.count, 0) + rejected;

  return (
    <div className="rounded-3xl border-[1.5px] border-ink bg-white/40 p-5">
      <div className="mb-3 flex items-center justify-between font-label text-[11px] uppercase tracking-[0.08em]">
        <span className="text-ink">Where things stand</span>
        <span className="text-muted-ink">
          {total} tracked
        </span>
      </div>

      {total === 0 ? (
        <p className="font-display text-lg text-ink/70">
          Nothing tracked yet.
        </p>
      ) : (
        <>
          {funnelRows.map((r) => (
            <Row key={r.stage} stage={r.stage} count={r.count} max={max} />
          ))}

          {rejected > 0 && (
            <div className="mt-2 border-t border-dashed border-ink/15 pt-2">
              <Row stage="REJECTED" count={rejected} max={max} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
