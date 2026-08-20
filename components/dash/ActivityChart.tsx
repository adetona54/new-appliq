import type { WeekBucket } from "@/lib/activity";

// Eight weeks of effort, stacked by what the effort was.
//
// Columns rather than a line: these are counts of discrete events in a bucket,
// and a line between them would imply a continuous quantity that was passed
// through on the way. Stacked rather than grouped because the two series really
// are parts of one whole — "things you did that week" — and at phone width two
// grouped bars per column would be about 8px each.
//
// Two series, so a legend is mandatory (identity is never colour-alone). Values
// are not gated behind hover: the newest column is directly labelled, and the
// full numbers live in the table below, which is plain markup and needs no JS.
//
// Colours are the validated chart tokens, not the pill palette — see the note
// in app/globals.css.

const PLOT_H = 132; // px of plot area, excluding the axis band

function fmtWeek(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function ActivityChart({ weeks }: { weeks: WeekBucket[] }) {
  const totals = weeks.map((w) => w.saved + w.applied);
  const max = Math.max(1, ...totals);
  const grand = totals.reduce((s, n) => s + n, 0);
  const newest = weeks.length - 1;

  return (
    <div className="rounded-3xl border-[1.5px] border-ink bg-white/40 p-5">
      <div className="mb-1 flex items-center justify-between font-label text-[11px] uppercase tracking-[0.08em]">
        <span className="text-ink">Your last 8 weeks</span>
        <span className="text-muted-ink">{grand} actions</span>
      </div>

      {/* Legend — always present at two series, and it mirrors the mark
          (a rect for bars, not a line key). */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-label text-[10px] uppercase tracking-[0.06em] text-muted-ink">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[2px] bg-chart-saved" />
          Saved
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[2px] bg-chart-applied" />
          Applied
        </span>
      </div>

      {grand === 0 ? (
        <p className="font-display text-lg text-ink/70">
          No activity in the last eight weeks.
        </p>
      ) : (
        <div className="flex items-end gap-1.5" style={{ height: PLOT_H }}>
          {weeks.map((w, i) => {
            const total = w.saved + w.applied;
            const label = `Week of ${fmtWeek(w.start)}: ${w.saved} saved, ${w.applied} applied`;
            return (
              <div
                key={w.start.toISOString()}
                className="group relative flex h-full flex-1 flex-col justify-end"
                tabIndex={0}
                aria-label={label}
              >
                {/* Selective direct label: only the newest column, and only
                    when there is something to report. A number on every column
                    is chaos and goes unread. */}
                {i === newest && total > 0 && (
                  <span className="mb-1 text-center text-[11px] font-medium tabular-nums text-ink">
                    {total}
                  </span>
                )}

                {/* Segments, applied on top (further along the pipeline).
                    gap-[2px] is the surface gap that separates them — never a
                    stroke drawn around the marks. */}
                <div className="flex flex-col justify-end gap-[2px]">
                  {w.applied > 0 && (
                    <div
                      className="mx-auto w-full max-w-6 rounded-t-[4px] bg-chart-applied"
                      style={{ height: (w.applied / max) * (PLOT_H - 22) }}
                    />
                  )}
                  {w.saved > 0 && (
                    <div
                      className={`mx-auto w-full max-w-6 bg-chart-saved ${
                        w.applied > 0 ? "" : "rounded-t-[4px]"
                      }`}
                      style={{ height: (w.saved / max) * (PLOT_H - 22) }}
                    />
                  )}
                </div>

                {/* Hover/focus readout. CSS-only, so the chart still costs no
                    JavaScript. Value leads, series name follows. */}
                <div
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden w-max -translate-x-1/2 rounded-lg border-[1.5px] border-ink bg-paper px-2.5 py-1.5 text-left shadow-[3px_3px_0_0_var(--color-ink)] group-hover:block group-focus-within:block"
                >
                  <p className="font-label text-[9px] uppercase tracking-[0.06em] text-muted-ink">
                    Week of {fmtWeek(w.start)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                    <span aria-hidden className="h-0.5 w-2.5 rounded-full bg-chart-saved" />
                    <span className="font-semibold tabular-nums text-ink">{w.saved}</span>
                    <span className="text-muted-ink">saved</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-[11px]">
                    <span aria-hidden className="h-0.5 w-2.5 rounded-full bg-chart-applied" />
                    <span className="font-semibold tabular-nums text-ink">{w.applied}</span>
                    <span className="text-muted-ink">applied</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Axis band. Only the ends are labelled — eight dates at phone width
          collide, and the tooltip carries the rest. */}
      <div className="mt-2 flex items-center justify-between border-t border-ink/15 pt-1.5 font-label text-[10px] uppercase tracking-[0.05em] text-muted-ink">
        <span>{fmtWeek(weeks[0].start)}</span>
        <span>Now</span>
      </div>

      {/* The table view. Required so no value is reachable only by hovering,
          and it doubles as the screen-reader path through the data. */}
      <details className="mt-3">
        <summary className="cursor-pointer font-label text-[10px] uppercase tracking-[0.06em] text-muted-ink hover:text-ink">
          View as table
        </summary>
        <table className="mt-2 w-full text-left text-[11px]">
          <thead className="font-label text-[9px] uppercase tracking-[0.06em] text-muted-ink">
            <tr>
              <th scope="col" className="py-1 font-normal">Week of</th>
              <th scope="col" className="py-1 text-right font-normal">Saved</th>
              <th scope="col" className="py-1 text-right font-normal">Applied</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {weeks.map((w) => (
              <tr key={w.start.toISOString()} className="border-t border-dashed border-ink/15">
                <td className="py-1">{fmtWeek(w.start)}</td>
                <td className="py-1 text-right">{w.saved}</td>
                <td className="py-1 text-right">{w.applied}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
