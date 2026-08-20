import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/current-user";
import { buildAttention, buildCalendar, buildDashboard } from "@/lib/dashboard";
import { displayName } from "@/lib/format";
import { AppShell } from "@/components/AppShell";
import { StatCards } from "@/components/dash/StatCards";
import { Spotlight, type SpotlightApp } from "@/components/dash/Spotlight";
import { ApplicationsList, type ListApp } from "@/components/dash/ApplicationsList";
import { MiniCalendar } from "@/components/dash/MiniCalendar";
import { NeedsAttention } from "@/components/dash/NeedsAttention";
import { LetterWatch } from "@/components/dash/LetterWatch";
import { buildLetterWatch } from "@/lib/recommenders";
import {
  buildActivity,
  buildWeeklyActivity,
  activityLine,
  ACTIVITY_WINDOW_DAYS,
} from "@/lib/activity";
import { countByStage, type StageValue } from "@/lib/pipeline";
import { ActivityChart } from "@/components/dash/ActivityChart";
import { PipelineFunnel } from "@/components/dash/PipelineFunnel";

export const dynamic = "force-dynamic";

// Pillar 5 — Progress Dashboard, redesigned (docs/spike/reference-dashboard-*).
// The contract (PM): confident, professional, everything about how the
// applications are performing in one glance, mobile-first. Composition:
// greeting + status line → three accent stat cards → the ink "most urgent"
// spotlight → applications whose checklists expand in place → deadline
// calendar + cross-application "needs attention" list. Every number still
// flows through lib/dashboard, downstream of Pillars 1–4.

/** Weeks shown in the activity chart. Also sizes the history query below. */
const CHART_WEEKS = 8;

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
      requiredMaterials: {
        select: {
          id: true,
          label: true,
          status: true,
          kind: true,
          recommenderName: true,
          requestedAt: true,
          dueDate: true,
        },
      },
    },
  });

  const now = new Date();
  const d = buildDashboard(opportunities, now);

  // Activity is the only thing on this page that asks a question about *time*
  // rather than current state, so it's the only thing that needs history
  // (lib/activity.ts). One fetch serves both readers — the 7-day headline
  // sentence and the 8-week chart — so the two can never disagree about what
  // happened. Sized to the longer of the two, plus a day of slack so a row
  // written just outside the window can't flicker in and out between renders.
  const historyDays = Math.max(ACTIVITY_WINDOW_DAYS, CHART_WEEKS * 7) + 1;
  const windowStart = new Date(now.getTime() - historyDays * 24 * 60 * 60 * 1000);
  const events = await prisma.stageEvent.findMany({
    where: {
      opportunity: { userId: user.id },
      createdAt: { gte: windowStart },
    },
    select: { from: true, to: true, createdAt: true },
  });
  const createdAt = await prisma.opportunity.findMany({
    where: { userId: user.id, createdAt: { gte: windowStart } },
    select: { createdAt: true },
  });

  const history = {
    events: events.map((e) => ({
      from: e.from as StageValue | null,
      to: e.to as StageValue,
      createdAt: e.createdAt,
    })),
    createdAt: createdAt.map((o) => o.createdAt),
  };
  const activity = buildActivity(history, now);
  const weeklyActivity = buildWeeklyActivity(history, now, CHART_WEEKS);
  const funnel = countByStage(opportunities.map((o) => ({ stage: o.stage as StageValue })));
  // "Waiting on you" means active and not yet fully assembled — an application
  // whose checklist is done is waiting on the institution, not the student.
  const openCount = d.active.filter((e) => e.ready < e.total).length;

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

  // Letters are the one checklist item the student can't just sit down and
  // finish, so they get their own watch list rather than being buried in
  // "needs attention" alongside a CV they could write tonight.
  const letters = buildLetterWatch(
    d.active.map((e) => {
      const src = opportunities.find((o) => o.id === e.id)!;
      return {
        opportunityId: e.id,
        organization: e.organization,
        title: e.title,
        materials: src.requiredMaterials,
      };
    }),
    now,
  );

  const monthLabel = now.toLocaleDateString("en-GB", { month: "long" });
  const empty = d.activeCount === 0 && d.documentsTotal === 0;

  return (
    <AppShell active="dashboard" user={user} width="6xl">
      <header>
        <p className="font-label text-xs uppercase tracking-widest text-muted-ink">
          Dashboard · {monthLabel}
        </p>
        <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">
          {greeting(now.getHours())}, <em>{displayName(user)}</em>.
        </h1>

        {/* The week in one sentence. Sized between the greeting and the meta
            line because it carries the actual news — and it's derived
            arithmetic over stage history, never a guess (lib/activity.ts). */}
        {!empty && (
          <p className="mt-4 max-w-xl border-l-[3px] border-lime pl-3.5 text-base leading-relaxed sm:text-lg">
            {activityLine(activity, openCount)}
          </p>
        )}

        <p className="mt-4 text-sm text-muted-ink">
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
      </header>

      {empty ? (
        <div className="mt-10 rounded-3xl border-[1.5px] border-dashed border-ink/25 p-10 text-center">
          <p className="font-display text-2xl">Nothing to report yet.</p>
          <p className="mt-2 text-sm text-muted-ink">
            Add an opportunity and its documents — this page fills in as you go.
          </p>
          <Link
            href="/opportunities/new"
            className="mt-6 inline-block min-h-11 rounded-full border-[1.5px] border-ink bg-lime px-5 py-3 font-label text-xs uppercase tracking-wide text-ink transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] active:translate-x-0 active:translate-y-0 active:shadow-none sm:py-2.5"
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
              <ActivityChart weeks={weeklyActivity} />
              <PipelineFunnel rows={funnel} />
              <MiniCalendar month={calendar} />
              <LetterWatch rows={letters} />
              <NeedsAttention rows={attention} />
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
