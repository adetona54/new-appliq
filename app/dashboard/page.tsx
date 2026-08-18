import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/current-user";
import { buildAttention, buildCalendar, buildDashboard } from "@/lib/dashboard";
import { displayName } from "@/lib/format";
import { ViewNav } from "@/components/ViewNav";
import { BottomNav } from "@/components/BottomNav";
import { SignOutButton } from "@/components/SignOutButton";
import { syncNotifications, getNotifications } from "@/lib/notification-service";
import { StatCards } from "@/components/dash/StatCards";
import { Spotlight, type SpotlightApp } from "@/components/dash/Spotlight";
import { ApplicationsList, type ListApp } from "@/components/dash/ApplicationsList";
import { MiniCalendar } from "@/components/dash/MiniCalendar";
import { NeedsAttention } from "@/components/dash/NeedsAttention";
import { NotificationBell } from "@/components/dash/NotificationBell";

export const dynamic = "force-dynamic";

// Pillar 5 — Progress Dashboard, redesigned (docs/spike/reference-dashboard-*).
// The contract (PM): confident, professional, everything about how the
// applications are performing in one glance, mobile-first. Composition:
// greeting + status line → three accent stat cards → the ink "most urgent"
// spotlight → applications whose checklists expand in place → deadline
// calendar + cross-application "needs attention" list. Every number still
// flows through lib/dashboard, downstream of Pillars 1–4.

function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await requireOnboardedUser();

  const opportunities = await prisma.opportunity.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      title: true,
      organization: true,
      applicationUrl: true,
      deadline: true,
      stage: true,
      requiredMaterials: { select: { id: true, label: true, status: true } },
    },
  });

  const now = new Date();
  const d = buildDashboard(opportunities, now);

  // In-app deadline alerts: reconcile the stored set with what the deadlines
  // say right now, then read the feed back. At most one visit stale, and it
  // self-heals after any outage (see lib/notification-service.ts).
  await syncNotifications(user.id);
  const feed = await getNotifications(user.id);

  const spotlightApp: SpotlightApp | null = d.mostUrgent
    ? (() => {
        const src = opportunities.find((o) => o.id === d.mostUrgent!.id)!;
        return {
          id: src.id,
          title: src.title,
          organization: src.organization,
          applicationUrl: src.applicationUrl,
          daysLeft: d.mostUrgent!.daysLeft,
          ready: d.mostUrgent!.ready,
          total: d.mostUrgent!.total,
          materials: src.requiredMaterials,
        };
      })()
    : null;

  const listApps: ListApp[] = d.active.map((e) => {
    const src = opportunities.find((o) => o.id === e.id)!;
    return {
      id: e.id,
      title: e.title,
      organization: e.organization,
      deadlineIso: e.deadline ? e.deadline.toISOString() : null,
      percent: e.percent,
      ready: e.ready,
      total: e.total,
      materials: src.requiredMaterials,
    };
  });

  const calendar = buildCalendar(
    d.active.map((e) => e.deadline),
    now,
  );

  const attention = buildAttention(
    d.active.map((e) => ({
      id: e.id,
      organization: e.organization,
      materials: opportunities.find((o) => o.id === e.id)!.requiredMaterials,
    })),
  );

  const monthLabel = now.toLocaleDateString("en-GB", { month: "long" });
  const empty = d.activeCount === 0 && d.documentsTotal === 0;

  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-12 sm:pb-16 sm:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-ink">
            Dashboard · {monthLabel}
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
            {greeting(now.getHours())},{" "}
            <em>{displayName(user)}</em>.
          </h1>
          <p className="mt-2.5 text-sm text-muted-ink">
            {d.activeCount} active{" "}
            {d.activeCount === 1 ? "application" : "applications"}
            {d.overdue > 0 ? (
              <>
                {" "}
                ·{" "}
                <span className="font-medium text-coral">
                  {d.overdue} overdue
                </span>
              </>
            ) : null}
            {d.dueThisWeek > 0 && <> · {d.dueThisWeek} due this week</>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <SignOutButton />
          <NotificationBell items={feed} />
          <ViewNav active="dashboard" />
          <Link
            href="/opportunities/new"
            className="min-h-11 rounded-md border-[1.5px] border-ink bg-ink px-4 py-3 font-mono text-xs uppercase tracking-wide text-paper transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] active:translate-x-0 active:translate-y-0 active:shadow-none sm:py-2.5"
          >
            New
          </Link>
        </div>
      </header>

      {empty ? (
        <div className="mt-10 rounded-3xl border-[1.5px] border-dashed border-ink/25 p-10 text-center">
          <p className="font-serif text-2xl">Nothing to report yet.</p>
          <p className="mt-2 text-sm text-muted-ink">
            Add an opportunity and its documents — this page fills in as you go.
          </p>
          <Link
            href="/opportunities/new"
            className="mt-6 inline-block min-h-11 rounded-full border-[1.5px] border-ink bg-lime px-5 py-3 font-mono text-xs uppercase tracking-wide text-ink transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] active:translate-x-0 active:translate-y-0 active:shadow-none sm:py-2.5"
          >
            Add an opportunity
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-8">
            <StatCards
              dueThisWeek={d.dueThisWeek}
              overdue={d.overdue}
              documentsReady={d.documentsReady}
              documentsTotal={d.documentsTotal}
              averageReadiness={d.averageReadiness}
            />
          </div>

          <div className="mt-5 grid items-start gap-5 sm:grid-cols-[1fr_340px]">
            <div className="flex flex-col gap-5">
              {spotlightApp && <Spotlight app={spotlightApp} />}
              <ApplicationsList
                apps={listApps}
                defaultOpenId={d.mostUrgent?.id}
              />
            </div>
            <div className="flex flex-col gap-5">
              <MiniCalendar month={calendar} />
              <NeedsAttention rows={attention} />
            </div>
          </div>
        </>
      )}

      <BottomNav active="dashboard" />
    </main>
  );
}
