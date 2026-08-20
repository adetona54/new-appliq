import Link from "next/link";
import type { MaterialStatusValue } from "@/lib/completion";
import { formatDaysLeft } from "@/lib/format";

// "Most urgent" — the one application the student should look at first.
// Ink card on paper: the dashboard's single dark block, so the eye lands
// here before anything else (composition per docs/spike/reference-dashboard-*).
// The segmented bar is the honest centrepiece: one segment per required
// document, lime = ready, butter = in progress, faint = missing.
export interface SpotlightApp {
  id: string;
  title: string;
  organization: string | null;
  applicationUrl: string | null;
  daysLeft: number | null;
  ready: number;
  total: number;
  materials: { id: string; label: string; status: MaterialStatusValue }[];
}

const SEGMENT_CLASS: Record<MaterialStatusValue, string> = {
  READY: "bg-lime",
  IN_PROGRESS: "bg-butter",
  MISSING: "bg-paper/20",
};

export function Spotlight({ app }: { app: SpotlightApp }) {
  const overdue = app.daysLeft !== null && app.daysLeft < 0;
  const when = formatDaysLeft(app.daysLeft);

  return (
    <section className="relative overflow-hidden rounded-3xl border-[1.5px] border-ink bg-ink p-6 text-paper sm:p-7">
      <p className="flex items-center gap-2.5 font-label text-[11px] uppercase tracking-[0.08em] text-lime">
        <span aria-hidden>✦</span> Most urgent
      </p>
      <h2 className="mt-2.5 max-w-[520px] font-display text-2xl leading-[1.05] tracking-tight sm:text-3xl">
        {app.organization ? `${app.organization} — ` : ""}
        {app.title}
      </h2>
      <p className="mt-2 text-[13px] text-paper/65">
        {overdue ? (
          <span className="font-medium text-coral">{when}</span>
        ) : (
          <>Due in {when}</>
        )}{" "}
        · {app.ready} of {app.total} document{app.total === 1 ? "" : "s"} ready
      </p>

      {app.materials.length > 0 && (
        <div
          aria-hidden
          className="mt-4 flex max-w-[420px] gap-1"
          title={`${app.ready} of ${app.total} ready`}
        >
          {app.materials.map((m) => (
            <div
              key={m.id}
              className={`h-1.5 flex-1 rounded-full ${SEGMENT_CLASS[m.status]}`}
            />
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2.5">
        <Link
          href={`/opportunities/${app.id}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-ink bg-lime px-5 py-2.5 text-sm font-semibold text-ink transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-paper)] active:translate-x-0 active:translate-y-0 active:shadow-none"
        >
          Open checklist →
        </Link>
        {app.applicationUrl && (
          <a
            href={app.applicationUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-paper/40 px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-paper/10 active:bg-paper/15"
          >
            View application ↗
          </a>
        )}
      </div>
    </section>
  );
}
