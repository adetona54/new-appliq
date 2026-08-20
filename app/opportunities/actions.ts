"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  OpportunityType,
  MaterialStatus,
  MaterialKind,
  Stage,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/current-user";
import { displayName } from "@/lib/format";
import { kindForLabel } from "@/lib/material-templates";
import { syncOpportunityReminders } from "@/lib/reminder-service";
import { sendOpportunityAddedEmail } from "@/lib/opportunity-email";

const APP_BASE_URL = process.env.APP_BASE_URL || "http://localhost:3000";

// ---------------------------------------------------------------------------
// Pillar 1 server actions. Every mutation is scoped to getCurrentUser() so a
// user can only ever touch their own opportunities/materials — the ownership
// checks here are the authorization boundary until NextAuth arrives.
// ---------------------------------------------------------------------------

function str(formData: FormData, key: string): string {
  return (formData.get(key) as string | null)?.trim() ?? "";
}

function optionalStr(formData: FormData, key: string): string | null {
  const v = str(formData, key);
  return v.length > 0 ? v : null;
}

/** A `yyyy-mm-dd` field → Date, or null when blank or unparseable. */
function optionalDate(formData: FormData, key: string): Date | null {
  const v = optionalStr(formData, key);
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * The recommender block for a create/update, normalised against `kind`.
 *
 * A DOCUMENT clears every recommender field rather than leaving them set. If a
 * student converts a letter back into a document, stale data that the UI no
 * longer shows would still drive lib/recommenders if it were ever converted
 * back — invisible state that silently changes behaviour is worse than a
 * retyped name.
 */
function recommenderFields(formData: FormData, kind: MaterialKind) {
  if (kind !== MaterialKind.RECOMMENDATION) {
    return {
      recommenderName: null,
      recommenderEmail: null,
      requestedAt: null,
      dueDate: null,
    };
  }
  return {
    recommenderName: optionalStr(formData, "recommenderName"),
    recommenderEmail: optionalStr(formData, "recommenderEmail"),
    requestedAt: optionalDate(formData, "requestedAt"),
    dueDate: optionalDate(formData, "dueDate"),
  };
}

function materialKind(formData: FormData): MaterialKind {
  const raw = str(formData, "kind");
  return raw in MaterialKind
    ? (raw as MaterialKind)
    : MaterialKind.DOCUMENT;
}

/** Resolve a material only if it belongs to the current user. Throws otherwise. */
async function ownedMaterial(materialId: string) {
  const user = await getCurrentUser();
  const material = await prisma.requiredMaterial.findUnique({
    where: { id: materialId },
    include: { opportunity: { select: { id: true, userId: true } } },
  });
  if (!material || material.opportunity.userId !== user.id) {
    throw new Error("Material not found");
  }
  return material;
}

/** Resolve an opportunity only if it belongs to the current user. Throws otherwise. */
async function ownedOpportunity(opportunityId: string) {
  const user = await getCurrentUser();
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: { id: true, userId: true, stage: true },
  });
  if (!opportunity || opportunity.userId !== user.id) {
    throw new Error("Opportunity not found");
  }
  return opportunity;
}

export async function createOpportunity(formData: FormData) {
  const user = await getCurrentUser();

  const title = str(formData, "title");
  if (!title) throw new Error("Title is required");

  const typeRaw = str(formData, "type");
  const type =
    typeRaw in OpportunityType
      ? (typeRaw as OpportunityType)
      : OpportunityType.OTHER;

  const deadlineRaw = optionalStr(formData, "deadline");
  const deadline = deadlineRaw ? new Date(deadlineRaw) : null;

  const opportunity = await prisma.opportunity.create({
    data: {
      userId: user.id,
      title,
      type,
      organization: optionalStr(formData, "organization"),
      applicationUrl: optionalStr(formData, "applicationUrl"),
      deadline: deadline && !Number.isNaN(deadline.getTime()) ? deadline : null,
      // Genesis event: `from` is null because the opportunity did not move
      // here, it began here. buildActivity() reads that null and correctly
      // scores this as a save rather than as pipeline progress.
      stageEvents: { create: { from: null, to: Stage.SAVED } },
    },
  });

  // Pillar 6: documents ticked in from "Add by Link" seed the checklist. They
  // start Missing like any hand-added material — the point is having them on
  // the list, not pretending they're done.
  const materials = formData
    .getAll("material")
    .map((m) => String(m).trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 15);
  if (materials.length) {
    await prisma.requiredMaterial.createMany({
      data: materials.map((label) => ({
        opportunityId: opportunity.id,
        label,
        // Letters are identified at creation, not at render: a "letters of
        // recommendation" row extracted from a programme page has to start
        // tracking who's been asked from the moment it exists.
        kind: kindForLabel(label) as MaterialKind,
        status: MaterialStatus.MISSING,
      })),
    });
  }

  // Pillar 3: schedule the 7d/3d/morning-of email reminders for this deadline.
  await syncOpportunityReminders(opportunity.id);

  // Instant "you're tracking this" confirmation. Never throws, so a mail hiccup
  // can't fail the creation the user just completed.
  await sendOpportunityAddedEmail({
    to: user.email,
    recipientName: displayName(user),
    opportunityTitle: opportunity.title,
    organization: opportunity.organization,
    deadline: opportunity.deadline,
    opportunityUrl: `${APP_BASE_URL}/opportunities/${opportunity.id}`,
  });

  revalidatePath("/");
  redirect(`/opportunities/${opportunity.id}`);
}

export async function updateDeadline(
  opportunityId: string,
  // A `yyyy-mm-dd` string from the date input, or null/"" to clear the deadline.
  deadline: string | null,
) {
  await ownedOpportunity(opportunityId);

  let parsed: Date | null = null;
  if (deadline && deadline.trim()) {
    const d = new Date(deadline);
    parsed = Number.isNaN(d.getTime()) ? null : d;
  }

  await prisma.opportunity.update({
    where: { id: opportunityId },
    data: { deadline: parsed },
  });

  // Pillar 3: the deadline moved (or was cleared) — reconcile the scheduled
  // reminders so the 7d/3d/morning-of windows match. Idempotent; clearing the
  // deadline cancels the scheduled set.
  await syncOpportunityReminders(opportunityId);

  // Deadline drives urgency on the detail header, the home list, and the board.
  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath(`/opportunities/${opportunityId}`);
}

export async function updateStage(opportunityId: string, stage: Stage) {
  if (!(stage in Stage)) throw new Error("Invalid stage");
  const existing = await ownedOpportunity(opportunityId);

  // A no-op tap (dragging a card back where it was, double-tapping a stage)
  // must not write history — it would show up as activity the student didn't do.
  if (existing.stage === stage) return;

  // The update and its history row go together or not at all: a stage change
  // with no event is invisible to the activity summary forever, and an event
  // with no change is a lie. Nothing else writes stage_events.
  await prisma.$transaction([
    prisma.opportunity.update({
      where: { id: opportunityId },
      data: { stage },
    }),
    prisma.stageEvent.create({
      data: { opportunityId, from: existing.stage, to: stage },
    }),
  ]);

  // Stage shows on the board, the home list, and the detail header.
  revalidatePath("/pipeline");
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath(`/opportunities/${opportunityId}`);
}

export async function deleteOpportunity(opportunityId: string) {
  await ownedOpportunity(opportunityId);
  await prisma.opportunity.delete({ where: { id: opportunityId } });
  revalidatePath("/");
  redirect("/");
}

export async function addMaterial(opportunityId: string, formData: FormData) {
  await ownedOpportunity(opportunityId);

  const label = str(formData, "label");
  if (!label) throw new Error("Material label is required");

  const kind = materialKind(formData);

  await prisma.requiredMaterial.create({
    data: {
      opportunityId,
      label,
      note: optionalStr(formData, "note"),
      kind,
      ...recommenderFields(formData, kind),
      // New materials start Missing — the checklist's whole point is watching
      // them move toward Ready.
      status: MaterialStatus.MISSING,
    },
  });

  revalidatePath(`/opportunities/${opportunityId}`);
  revalidatePath("/");
  revalidatePath("/dashboard");
}

export async function updateMaterialStatus(
  materialId: string,
  status: MaterialStatus,
) {
  if (!(status in MaterialStatus)) throw new Error("Invalid status");
  const material = await ownedMaterial(materialId);

  await prisma.requiredMaterial.update({
    where: { id: materialId },
    data: { status },
  });

  revalidatePath(`/opportunities/${material.opportunity.id}`);
  revalidatePath("/");
  revalidatePath("/dashboard");
}

export async function updateMaterial(materialId: string, formData: FormData) {
  const material = await ownedMaterial(materialId);

  const label = str(formData, "label");
  if (!label) throw new Error("Material label is required");

  const kind = materialKind(formData);

  await prisma.requiredMaterial.update({
    where: { id: materialId },
    data: {
      label,
      note: optionalStr(formData, "note"),
      kind,
      ...recommenderFields(formData, kind),
    },
  });

  revalidatePath(`/opportunities/${material.opportunity.id}`);
  revalidatePath("/dashboard");
}

/**
 * One-tap "I asked them today" — the single most common letter update, and the
 * one worth not making a student open a form for on a phone. Idempotent: an
 * already-requested letter keeps its original date, because the nudge clock
 * should run from the first ask, not the most recent tap.
 */
export async function markRecommenderRequested(materialId: string) {
  const material = await ownedMaterial(materialId);
  if (material.kind !== MaterialKind.RECOMMENDATION) {
    throw new Error("Not a recommendation letter");
  }

  if (!material.requestedAt) {
    await prisma.requiredMaterial.update({
      where: { id: materialId },
      data: { requestedAt: new Date() },
    });
  }

  revalidatePath(`/opportunities/${material.opportunity.id}`);
  revalidatePath("/dashboard");
}

export async function deleteMaterial(materialId: string) {
  const material = await ownedMaterial(materialId);
  await prisma.requiredMaterial.delete({ where: { id: materialId } });
  revalidatePath(`/opportunities/${material.opportunity.id}`);
  revalidatePath("/");
  revalidatePath("/dashboard");
}
