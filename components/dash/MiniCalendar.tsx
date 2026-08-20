import type { CalendarMonth } from "@/lib/dashboard";

// One month, one dot per dated day — the dot's colour is the hottest deadline
// that day (coral ≤7d, butter ≤14d, lilac later), which is the same scale the
// badges use (§4: one urgency language everywhere). Computed server-side via
// buildCalendar so timezone handling stays in one tested place.
const DOT_CLASS: Record<string, string> = {
  hot: "bg-coral",
  warm: "bg-butter",
  cool: "bg-lilac",
};

const DOW = ["S", "M", "T", "W", "T", "F", "S"];

export function MiniCalendar({ month }: { month: CalendarMonth }) {
  const datedDays = month.cells.filter((c) => c.urgency).length;

  return (
    <div className="rounded-3xl border-[1.5px] border-ink bg-white/40 p-5">
      <div className="mb-3.5 flex items-center justify-between font-label text-[11px] uppercase tracking-[0.08em]">
        <span className="text-ink">{month.monthLabel}</span>
        <span className="text-muted-ink">{datedDays} dated</span>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {DOW.map((d, i) => (
          <div
            key={i}
            className="py-1 text-center font-label text-[9px] uppercase text-muted-ink"
          >
            {d}
          </div>
        ))}
        {month.cells.map((c, i) =>
          c.day === null ? (
            <div key={`pad-${i}`} aria-hidden />
          ) : (
            <div
              key={c.day}
              className={`relative flex aspect-square items-start justify-start rounded-md border p-1 font-label text-[10px] ${
                c.today
                  ? "border-ink bg-ink font-medium text-paper"
                  : "border-ink/15 bg-paper text-ink"
              }`}
            >
              {c.day}
              {c.urgency && (
                <span
                  aria-hidden
                  className={`absolute bottom-1 right-1 size-[5px] rounded-full ${DOT_CLASS[c.urgency]}`}
                />
              )}
            </div>
          ),
        )}
      </div>

      <div className="mt-3 flex items-center gap-3.5 font-label text-[9px] uppercase tracking-[0.05em] text-muted-ink">
        <span className="flex items-center gap-1">
          <span aria-hidden className="size-[5px] rounded-full bg-coral" /> ≤7d
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden className="size-[5px] rounded-full bg-butter" /> ≤14d
        </span>
        <span className="flex items-center gap-1">
          <span aria-hidden className="size-[5px] rounded-full bg-lilac" /> later
        </span>
      </div>
    </div>
  );
}
