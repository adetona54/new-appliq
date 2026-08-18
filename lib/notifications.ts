import { NotificationKind } from "@prisma/client";
import { daysUntil } from "@/lib/urgency";
import { isTerminal } from "@/lib/dashboard";
import type { StageValue } from "@/lib/pipeline";

// In-app notifications, pure half (mirrors lib/reminders ↔ reminder-service
// layering): which deadline alerts SHOULD exist right now, and how the stored
// set differs. No I/O; the service applies the plan.
//
// Model choice: state, not events. One alert per active opportunity whose
// deadline is within 7 days or overdue; `kind` is the TIGHTEST current band.
// A feed of fired-events would list "7 days left" and "3 days left" as two
// rows for one deadline — noise. Escalation re-surfaces by clearing readAt
// in the service, not by minting a second row.

/** Tightest alert band for a days-left value; null = no alert warranted. */
export function bandFor(daysLeft: number): NotificationKind | null {
  if (daysLeft < 0) return "DEADLINE_OVERDUE";
  if (daysLeft === 0) return "DEADLINE_TODAY";
  if (daysLeft <= 3) return "DEADLINE_3D";
  if (daysLeft <= 7) return "DEADLINE_7D";
  return null;
}

export interface NotificationSourceOpportunity {
  id: string;
  deadline: Date | null;
  stage: StageValue;
}

/** The alert set that should exist: opportunityId → tightest band. */
export function expectedNotifications(
  opportunities: NotificationSourceOpportunity[],
  now: Date,
): Map<string, NotificationKind> {
  const out = new Map<string, NotificationKind>();
  for (const o of opportunities) {
    if (isTerminal(o.stage) || !o.deadline) continue;
    const band = bandFor(daysUntil(o.deadline, now));
    if (band) out.set(o.id, band);
  }
  return out;
}

export interface ExistingNotification {
  id: string;
  opportunityId: string;
  kind: NotificationKind;
}

export interface NotificationDiff {
  toCreate: Array<{ opportunityId: string; kind: NotificationKind }>;
  /** kind changed — the service also clears readAt so escalation re-surfaces. */
  toUpdate: Array<{ id: string; kind: NotificationKind }>;
  /** reason vanished: deadline cleared/edited beyond 7d, or stage went terminal. */
  toDeleteIds: string[];
}

export function diffNotifications(
  expected: Map<string, NotificationKind>,
  existing: ExistingNotification[],
): NotificationDiff {
  const byOpportunity = new Map(existing.map((n) => [n.opportunityId, n]));

  const toCreate: NotificationDiff["toCreate"] = [];
  const toUpdate: NotificationDiff["toUpdate"] = [];
  const toDeleteIds: string[] = [];

  for (const n of existing) {
    if (!expected.has(n.opportunityId)) toDeleteIds.push(n.id);
  }
  for (const [opportunityId, kind] of expected) {
    const current = byOpportunity.get(opportunityId);
    if (!current) toCreate.push({ opportunityId, kind });
    else if (current.kind !== kind) toUpdate.push({ id: current.id, kind });
  }

  return { toCreate, toUpdate, toDeleteIds };
}

/** Feed order: overdue first, then today, 3d, 7d; ties by deadline proximity. */
export const KIND_RANK: Record<NotificationKind, number> = {
  DEADLINE_OVERDUE: 0,
  DEADLINE_TODAY: 1,
  DEADLINE_3D: 2,
  DEADLINE_7D: 3,
};
