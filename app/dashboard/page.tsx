import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/current-user";
import { buildDashboard } from "@/lib/dashboard";
import { displayName, formatDate } from "@/lib/format";
import { CompletionRing } from "@/components/CompletionRing";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StagePill, type StageValue } from "@/components/StagePill";
import { ViewNav } from "@/components/ViewNav";
import { BottomNav } from "@/components/BottomNav";
import { SignOutButton } from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

// Pillar 5 — Progress Dashboard. Every number comes from lib/dashboard, which
// is itself built on the Pillar 1 completion math and Pillar 4 urgency
// thresholds, so nothing here can drift from the list or the board.

function Stat({
  value,
  label,
  tone = "ink",
}: {
  value: string | number;
  label: string;
  tone?: "ink" | "coral" | "lime";
}) {
  const valueTone =
    tone === "coral" ? "text-coral" : tone === "lime" ? "text-ink" : "text-ink";
  return (
    <div className="rounded-2xl border border-ink/10 bg-white/40 p-5">
      <p className={`font-serif text-4xl tabular-nums ${valueTone}`}>{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-ink">
        {label}
      </p>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireOnboardedUser();

  const opportunities = await prisma.opportunity.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      title: true,
      organization: true,
      deadline: true,
      stage: true,
      requiredMaterials: { select: { status: true } },
    },
  });

  const d = buildDashboard(opportunities);

  return (
    <main className="mx-auto max-w-4xl px-5 pb-28 pt-12 sm:pb-16 sm:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-ink">
            {displayName(user)}&rsquo;s dashboard
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight sm:text-5xl">
            Where things <em>actually</em> stand.
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <SignOutButton />
          <ViewNav active="dashboard" />
        </div>
      </header>

      {d.activeCount === 0 && d.documentsTotal === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-ink/20 p-10 text-center">
          <p className="font-serif text-2xl">Nothing to report yet.</p>
          <p className="mt-2 text-sm text-muted-ink">
            Add an opportunity and its documents — this page fills in as you go.
          </p>
            <Link
              href="/opportunities/new"
              className="mt-6 inline-block min-h-11 rounded-md bg-lime px-5 py-3 font-mono text-xs uppercase tracking-wide text-ink transition-opacity hover:opacity-90 active:opacity-70 sm:py-2.5"
            >
              Add an opportunity
            </Link>
        </div>
      ) : (
        <>
          <section className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat value={d.dueThisWeek} label="Due this week" />
            <Stat
              value={d.overdue}
              label="Overdue"
              tone={d.overdue > 0 ? "coral" : "ink"}
            />
            <Stat
              value={`${d.documentsReady}/${d.documentsTotal}`}
              label="Documents ready"
            />
            <Stat value={d.activeCount} label="Still in flight" />
          </section>

          <section className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr]">
            <div className="flex items-center gap-5 rounded-2xl border border-ink/10 bg-white/40 p-6">
              <CompletionRing percent={d.averageReadiness} size={112} strokeWidth={10} />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-ink">
                  Average readiness
                </p>
                <p className="mt-1 font-serif text-xl">
                  across {d.activeCount}{" "}
                  {d.activeCount === 1 ? "application" : "applications"}
                </p>
                {d.offers > 0 && (
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-wide text-muted-ink">
                    {d.offers} {d.offers === 1 ? "offer" : "offers"} so far
                  </p>
                )}
              </div>
            </div>

            {d.mostUrgent ? (
              <Link
                href={`/opportunities/${d.mostUrgent.id}`}
                className="rounded-2xl border border-ink/10 bg-white/40 p-6 transition-colors hover:border-ink/25"
              >
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-ink">
                  Needs you first
                </p>
                <p className="mt-2 font-serif text-2xl leading-snug">
                  {d.mostUrgent.title}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <UrgencyBadge deadline={d.mostUrgent.deadline} />
                  <StagePill stage={d.mostUrgent.stage as StageValue} />
                  <span className="font-mono text-xs text-muted-ink">
                    {d.mostUrgent.ready}/{d.mostUrgent.total} ready
                  </span>
                </div>
              </Link>
            ) : (
              <div className="rounded-2xl border border-dashed border-ink/20 p-6">
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-ink">
                  Needs you first
                </p>
                <p className="mt-2 font-serif text-xl text-muted-ink">
                  Nothing with a deadline yet — add one and it shows up here.
                </p>
              </div>
            )}
          </section>

          <section className="mt-10">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted-ink">
              Upcoming
            </h2>
            {d.upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted-ink">
                No dated applications in flight.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {d.upcoming.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={`/opportunities/${e.id}`}
                      className="flex items-center gap-4 rounded-xl border border-ink/10 bg-white/40 px-4 py-3 transition-colors hover:border-ink/25"
                    >
                      <CompletionRing
                        percent={e.percent}
                        size={44}
                        strokeWidth={5}
                        caption=""
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-serif text-lg leading-snug">
                          {e.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <UrgencyBadge deadline={e.deadline} />
                          <span className="font-mono text-xs text-muted-ink">
                            {formatDate(e.deadline)}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-muted-ink">
                        {e.ready}/{e.total}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <BottomNav active="dashboard" />
    </main>
  );
}
