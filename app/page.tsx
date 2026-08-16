import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/current-user";
import { computeCompletion } from "@/lib/completion";
import { formatType, formatDate, displayName } from "@/lib/format";
import { CompletionRing } from "@/components/CompletionRing";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StagePill, type StageValue } from "@/components/StagePill";
import { ViewNav } from "@/components/ViewNav";
import { BottomNav } from "@/components/BottomNav";
import { SignOutButton } from "@/components/SignOutButton";

// Per-user, DB-backed view — render on demand rather than prerendering at build
// (there's no request context or DB during `next build`).
export const dynamic = "force-dynamic";

// Home = the opportunity list, with each row leading on document readiness so
// the checklist is the first thing a user experiences (CLAUDE.md §1/§4
// "document-first"), not a buried field.
export default async function HomePage() {
  const user = await requireOnboardedUser();
  const opportunities = await prisma.opportunity.findMany({
    where: { userId: user.id },
    include: { requiredMaterials: { select: { status: true } } },
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
  });

  return (
    <main className="mx-auto max-w-3xl px-5 pb-28 pt-12 sm:pb-16 sm:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-ink">
            {displayName(user)}&rsquo;s applications
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight sm:text-5xl">
            Every <em>document</em>, every deadline.
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <SignOutButton />
          <ViewNav active="list" />
          <Link
            href="/opportunities/new"
            className="min-h-11 rounded-md bg-ink px-4 py-3 font-mono text-xs uppercase tracking-wide text-paper transition-opacity hover:opacity-90 active:opacity-70 sm:py-2.5"
          >
            New
          </Link>
        </div>
      </header>

      <div className="mt-10 space-y-3">
        {opportunities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/20 p-10 text-center">
            <p className="font-serif text-2xl">Nothing tracked yet.</p>
            <p className="mt-2 text-sm text-muted-ink">
              Add your first scholarship, fellowship, or internship — then build
              its document checklist.
            </p>
            <Link
              href="/opportunities/new"
              className="mt-6 inline-block min-h-11 rounded-md bg-lime px-5 py-3 font-mono text-xs uppercase tracking-wide text-ink transition-opacity hover:opacity-90 active:opacity-70 sm:py-2.5"
            >
              Add an opportunity
            </Link>
          </div>
        ) : (
          opportunities.map((opp) => {
            const completion = computeCompletion(opp.requiredMaterials);
            return (
            <Link
              key={opp.id}
              href={`/opportunities/${opp.id}`}
              className="flex items-center gap-4 rounded-2xl border border-ink/10 bg-white/40 p-4 transition-colors hover:border-ink/25 active:border-ink/25 sm:gap-5 sm:p-5"
            >
              {/* Two sizes rather than one responsive ring: the SVG is sized
                  in px, so 68px on a 360px screen starves the title column. */}
              <CompletionRing
                percent={completion.percent}
                size={56}
                strokeWidth={6}
                caption=""
                className="sm:hidden"
              />
              <CompletionRing
                percent={completion.percent}
                size={68}
                strokeWidth={7}
                caption=""
                className="hidden sm:block"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[11px] uppercase tracking-widest text-muted-ink">
                  {formatType(opp.type)}
                  {opp.organization ? ` · ${opp.organization}` : ""}
                </p>
                <p className="mt-1 line-clamp-2 font-serif text-lg leading-snug sm:text-xl">
                  {opp.title}
                </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StagePill stage={opp.stage as StageValue} />
                    <UrgencyBadge deadline={opp.deadline} />
                    {opp.deadline && (
                      <span className="font-mono text-xs text-muted-ink">
                        {formatDate(opp.deadline)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="font-serif text-2xl tabular-nums">
                    {completion.ready}
                    <span className="text-muted-ink">/{completion.total}</span>
                  </span>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-ink">
                    ready
                  </p>
                </div>
              </Link>
            );
          })
        )}
      </div>

      <BottomNav active="list" />
    </main>
  );
}
