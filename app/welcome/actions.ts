"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { OpportunityType, MaterialStatus, MaterialKind, Stage } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { syncOpportunityReminders } from "@/lib/reminder-service";
import { templatesFor, kindForLabel } from "@/lib/material-templates";

// Onboarding (first-run) actions. Kept separate from app/opportunities/actions
// because these also move the user through the flow and stamp onboardedAt —
// the ordinary CRUD actions should stay unaware that onboarding exists.

/**
 * Step 2 → 3. Saves the optional profile fields.
 *
 * Every field is optional, and a blank one clears rather than preserves: the
 * form shows current values, so an emptied box is the student deleting it, not
 * declining to answer. Never blocks — a profile is worth having, but not worth
 * standing between a new user and their first checklist (CLAUDE.md §10).
 */
export async function saveProfile(formData: FormData) {
  const user = await getCurrentUser();

  const field = (key: string): string | null => {
    const v = String(formData.get(key) ?? "").trim();
    return v.length > 0 ? v.slice(0, 120) : null;
  };

  await prisma.user.update({
    where: { id: user.id },
    data: {
      school: field("school"),
      fieldOfStudy: field("fieldOfStudy"),
      country: field("country"),
    },
  });

  redirect("/welcome/opportunity");
}

/**
 * Step 3 → 4. Creates the user's first opportunity and hands off to the
 * checklist picker. Intentionally asks for less than the full "new
 * opportunity" form — title, type and deadline are enough to be useful, and
 * every extra field on a phone is a chance to abandon.
 */
export async function createFirstOpportunity(formData: FormData) {
  const user = await getCurrentUser();

  const title = String(formData.get("title") ?? "").trim();
  const typeRaw = String(formData.get("type") ?? "");
  const organization = String(formData.get("organization") ?? "").trim();
  const deadlineRaw = String(formData.get("deadline") ?? "").trim();

  if (!title) redirect("/welcome/opportunity?error=title");
  const type = (typeRaw in OpportunityType ? typeRaw : "OTHER") as OpportunityType;

  let deadline: Date | null = null;
  if (deadlineRaw) {
    const d = new Date(deadlineRaw);
    deadline = Number.isNaN(d.getTime()) ? null : d;
  }

  const opportunity = await prisma.opportunity.create({
    data: {
      userId: user.id,
      title,
      type,
      organization: organization || null,
      deadline,
      // Genesis event — see the equivalent in app/opportunities/actions.ts.
      // Onboarding creates opportunities too, and history that starts only
      // when a student uses the *other* form is history with a hole in it.
      stageEvents: { create: { from: null, to: Stage.SAVED } },
    },
  });

  // Pillar 3: schedule 7d/3d/morning-of from the very first opportunity, so a
  // student who never returns to the app still gets the nudge.
  await syncOpportunityReminders(opportunity.id);

  redirect(`/welcome/checklist/${opportunity.id}`);
}

/**
 * Step 3 → done. Writes the chosen starter documents, stamps onboardedAt, and
 * lands the user on the checklist itself — the product's centerpiece
 * (CLAUDE.md §1), not a dashboard.
 */
export async function finishOnboarding(opportunityId: string, formData: FormData) {
  const user = await getCurrentUser();

  const opportunity = await prisma.opportunity.findFirst({
    where: { id: opportunityId, userId: user.id },
    select: { id: true, type: true },
  });
  if (!opportunity) redirect("/welcome/opportunity");

  // Only accept labels that came from this type's template set; the rest of
  // the form is user-controlled and shouldn't be able to inject arbitrary rows.
  const allowed = new Set(templatesFor(opportunity.type).map((t) => t.label));
  const chosen = formData
    .getAll("materials")
    .map((v) => String(v))
    .filter((label) => allowed.has(label));

  if (chosen.length > 0) {
    await prisma.requiredMaterial.createMany({
      data: chosen.map((label) => ({
        opportunityId: opportunity.id,
        label,
        // Curated template kinds, so a starter "Recommendation letter" is a
        // tracked letter from the student's very first checklist onward.
        kind: kindForLabel(label) as MaterialKind,
        status: MaterialStatus.MISSING,
      })),
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { onboardedAt: new Date() },
  });

  revalidatePath("/");
  redirect(`/opportunities/${opportunity.id}`);
}

/** "I'll do this later" — stamps onboardedAt so the flow doesn't reappear. */
export async function skipOnboarding() {
  const user = await getCurrentUser();
  await prisma.user.update({
    where: { id: user.id },
    data: { onboardedAt: new Date() },
  });
  redirect("/");
}
