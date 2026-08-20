// Three headline numbers, one per accent — lime, lilac, butter — on hard-ink
// borders. Every value comes from lib/dashboard so these can never disagree
// with the list beneath them.
export function StatCards({
  dueThisWeek,
  overdue,
  documentsReady,
  documentsTotal,
  averageReadiness,
}: {
  dueThisWeek: number;
  overdue: number;
  documentsReady: number;
  documentsTotal: number;
  averageReadiness: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
      <div className="flex min-h-28 flex-col justify-between rounded-2xl border-[1.5px] border-ink bg-lime p-5">
        <p className="-ml-1 font-display text-5xl leading-[0.9] tracking-tight text-ink">
          {dueThisWeek}
        </p>
        <p className="mt-3 font-label text-[10px] uppercase tracking-[0.08em] text-ink/70">
          Due this week
          {overdue > 0 && (
            <span className="ml-1.5 rounded-full bg-ink px-1.5 py-0.5 text-[9px] font-medium text-paper">
              {overdue} overdue
            </span>
          )}
        </p>
      </div>

      <div className="flex min-h-28 flex-col justify-between rounded-2xl border-[1.5px] border-ink bg-lilac p-5">
        <p className="-ml-1 font-display text-5xl leading-[0.9] tracking-tight text-ink">
          {documentsReady}
          <span className="text-2xl text-ink/60">/{documentsTotal}</span>
        </p>
        <p className="mt-3 font-label text-[10px] uppercase tracking-[0.08em] text-ink/70">
          Documents ready
        </p>
      </div>

      <div className="flex min-h-28 flex-col justify-between rounded-2xl border-[1.5px] border-ink bg-butter p-5">
        <p className="-ml-1 font-display text-5xl leading-[0.9] tracking-tight text-ink">
          {averageReadiness}
          <span className="text-2xl text-ink/60">%</span>
        </p>
        <p className="mt-3 font-label text-[10px] uppercase tracking-[0.08em] text-ink/70">
          Average readiness
        </p>
      </div>
    </div>
  );
}
