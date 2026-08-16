import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { computeCompletion } from "@/lib/completion";
import { displayName } from "@/lib/format";
import type { StageValue } from "@/lib/pipeline";
import { ViewNav } from "@/components/ViewNav";
import { BottomNav } from "@/components/BottomNav";
import { SignOutButton } from "@/components/SignOutButton";
import { PipelineBoard } from "@/components/PipelineBoard";

// Per-user, DB-backed board — render on demand (no request context/DB at build).
export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  const user = await getCurrentUser();
  const opportunities = await prisma.opportunity.findMany({
    where: { userId: user.id },
    include: { requiredMaterials: { select: { status: true } } },
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
  });

  const cards = opportunities.map((opp) => {
    const { ready, total } = computeCompletion(opp.requiredMaterials);
    return {
      id: opp.id,
      title: opp.title,
      type: opp.type,
      organization: opp.organization,
      deadline: opp.deadline,
      stage: opp.stage as StageValue,
      ready,
      total,
    };
  });

  return (
    <main className="mx-auto max-w-5xl px-5 pb-28 pt-12 sm:pb-16 sm:pt-16">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-ink">
            {displayName(user)}&rsquo;s pipeline
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight sm:text-5xl">
            From <em>saved</em> to offer.
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <SignOutButton />
          <ViewNav active="pipeline" />
          <Link
            href="/opportunities/new"
            className="min-h-11 rounded-md bg-ink px-4 py-3 font-mono text-xs uppercase tracking-wide text-paper transition-opacity hover:opacity-90 active:opacity-70 sm:py-2.5"
          >
            New
          </Link>
        </div>
      </header>

      {cards.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-ink/20 p-10 text-center">
          <p className="font-serif text-2xl">Nothing in the pipeline yet.</p>
          <Link
            href="/opportunities/new"
            className="mt-6 inline-block min-h-11 rounded-md bg-lime px-5 py-3 font-mono text-xs uppercase tracking-wide text-ink transition-opacity hover:opacity-90 active:opacity-70 sm:py-2.5"
          >
            Add an opportunity
          </Link>
        </div>
      ) : (
        <PipelineBoard opportunities={cards} />
      )}

      <BottomNav active="pipeline" />
    </main>
  );
}
