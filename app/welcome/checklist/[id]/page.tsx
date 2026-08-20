import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { templatesFor } from "@/lib/material-templates";
import { finishOnboarding } from "@/app/welcome/actions";
import { OnboardingShell } from "@/components/OnboardingShell";
import { SubmitButton } from "@/components/SubmitButton";

export const dynamic = "force-dynamic";

// Step 3 of 3 — the payoff. The checklist is the wedge (CLAUDE.md §1), so
// onboarding ends by handing the user a populated one rather than a dashboard.
export default async function OnboardingChecklistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const opportunity = await prisma.opportunity.findFirst({
    where: { id, userId: user.id },
    select: { id: true, title: true, type: true },
  });
  if (!opportunity) notFound();

  const templates = templatesFor(opportunity.type);
  const finish = finishOnboarding.bind(null, opportunity.id);

  return (
    <OnboardingShell step={3} eyebrow="Required documents">
      <h1 className="mt-2 font-display text-4xl leading-tight">
        What does <em>{opportunity.title}</em> ask for?
      </h1>
      <p className="mt-3 text-sm text-muted-ink">
        We&rsquo;ve pre-selected the usual ones. Untick anything that
        doesn&rsquo;t apply — you can add or remove documents at any time.
      </p>

      <form action={finish} className="mt-8">
        <ul className="space-y-1">
          {templates.map((t) => (
            <li key={t.label}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-ink/10 bg-white/40 px-4 py-3 transition-colors hover:border-ink/25">
                <input
                  type="checkbox"
                  name="materials"
                  value={t.label}
                  defaultChecked={t.common}
                  className="size-4 accent-lime"
                />
                <span className="text-sm">{t.label}</span>
              </label>
            </li>
          ))}
        </ul>

        <p className="mt-4 font-label text-[10px] uppercase tracking-widest text-muted-ink">
          Each starts as Missing — you&rsquo;ll move them to In Progress and Ready
        </p>

        <SubmitButton
          pendingLabel="Building your checklist…"
          className="mt-6 w-full rounded-md bg-lime px-5 py-3 font-label text-xs uppercase tracking-wide text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          Build my checklist
        </SubmitButton>
      </form>
    </OnboardingShell>
  );
}
