import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { formatType } from "@/lib/format";
import type { MaterialStatusValue } from "@/lib/completion";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { OpportunityStage } from "@/components/OpportunityStage";
import { DeadlineControl } from "@/components/DeadlineControl";
import type { StageValue } from "@/components/StagePill";
import { ChecklistPanel } from "@/components/ChecklistPanel";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteOpportunity } from "@/app/opportunities/actions";

// The centerpiece: one opportunity, its deadline urgency, and — dominating the
// page — its document checklist (Pillar 1, the core wedge).
export default async function OpportunityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const opportunity = await prisma.opportunity.findFirst({
    where: { id, userId: user.id },
    include: { requiredMaterials: { orderBy: { createdAt: "asc" } } },
  });

  if (!opportunity) notFound();

  const materials = opportunity.requiredMaterials.map((m) => ({
    id: m.id,
    label: m.label,
    note: m.note,
    status: m.status as MaterialStatusValue,
  }));

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-widest text-muted-ink hover:text-ink"
      >
        ← All applications
      </Link>

      <header className="mt-6">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-ink">
          {formatType(opportunity.type)}
          {opportunity.organization ? ` · ${opportunity.organization}` : ""}
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight sm:text-5xl">
          {opportunity.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <UrgencyBadge deadline={opportunity.deadline} />
          <DeadlineControl
            opportunityId={opportunity.id}
            deadline={opportunity.deadline ? opportunity.deadline.toISOString() : null}
          />
          {opportunity.applicationUrl && (
            <a
              href={opportunity.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs uppercase tracking-wide text-ink underline decoration-lime decoration-2 underline-offset-4"
            >
              Application page ↗
            </a>
          )}
        </div>
      </header>

      <div className="mt-6">
        <OpportunityStage
          opportunityId={opportunity.id}
          stage={opportunity.stage as StageValue}
        />
      </div>

      <ChecklistPanel opportunityId={opportunity.id} materials={materials} />

      <form
        action={deleteOpportunity.bind(null, opportunity.id)}
        className="mt-10 border-t border-ink/10 pt-6"
      >
        <SubmitButton
          pendingLabel="Deleting…"
          className="font-mono text-xs uppercase tracking-wide text-muted-ink hover:text-coral disabled:opacity-50"
        >
          Delete this opportunity
        </SubmitButton>
      </form>
    </main>
  );
}
