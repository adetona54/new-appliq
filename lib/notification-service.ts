import { NotificationKind } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  KIND_RANK,
  diffNotifications,
  expectedNotifications,
} from "@/lib/notifications";
import { daysUntil } from "@/lib/urgency";

// In-app notifications, persistence half — the only writer of Notification
// rows, exactly as lib/reminder-service.ts is the only writer of Reminder
// rows. The pattern (from Pillar 3) is deliberate: scheduling math stays pure
// in lib/notifications, reconciliation with the database lives here, and the
// page triggers a sync before reading so the feed can be at most one visit
// stale — which also means it heals itself after a database outage.

/**
 * Reconciles stored alerts with what the current deadlines say should exist.
 * Idempotent: with no drift it performs zero writes. An escalation (7d → 3d →
 * today → overdue) clears readAt — new information must re-surface in the
 * bell, not hide behind an earlier "read".
 */
export async function syncNotifications(userId: string): Promise<void> {
  const opportunities = await prisma.opportunity.findMany({
    where: { userId },
    select: { id: true, deadline: true, stage: true },
  });

  const expected = expectedNotifications(opportunities, new Date());
  const existing = await prisma.notification.findMany({
    where: { userId },
    select: { id: true, opportunityId: true, kind: true },
  });

  const { toCreate, toUpdate, toDeleteIds } = diffNotifications(expected, existing);

  if (toCreate.length === 0 && toUpdate.length === 0 && toDeleteIds.length === 0) {
    return;
  }

  await prisma.$transaction([
    ...(toCreate.length
      ? [prisma.notification.createMany({ data: toCreate.map((c) => ({ ...c, userId })) })]
      : []),
    // One update per escalation — kinds differ per row, so updateMany can't
    // carry them. readAt: null is the escalation re-surface rule.
    ...toUpdate.map((u) =>
      prisma.notification.update({
        where: { id: u.id },
        data: { kind: u.kind, readAt: null },
      }),
    ),
    ...(toDeleteIds.length
      ? [prisma.notification.deleteMany({ where: { id: { in: toDeleteIds } } })]
      : []),
  ]);
}

export interface FeedItem {
  id: string;
  opportunityId: string;
  kind: NotificationKind;
  read: boolean;
  title: string;
  organization: string | null;
  /** Calendar days to the deadline, computed server-side at feed build. */
  daysLeft: number | null;
}

/** The bell's feed: band order first, deadline proximity within a band. */
export async function getNotifications(userId: string): Promise<FeedItem[]> {
  const rows = await prisma.notification.findMany({
    where: { userId },
    include: {
      opportunity: { select: { title: true, organization: true, deadline: true } },
    },
  });

  const now = new Date();
  const items: FeedItem[] = rows.map((r) => ({
    id: r.id,
    opportunityId: r.opportunityId,
    kind: r.kind,
    read: r.readAt !== null,
    title: r.opportunity.title,
    organization: r.opportunity.organization,
    daysLeft: r.opportunity.deadline
      ? daysUntil(r.opportunity.deadline, now)
      : null,
  }));

  return items.sort(
    (a, b) =>
      KIND_RANK[a.kind] - KIND_RANK[b.kind] ||
      (a.daysLeft ?? 0) - (b.daysLeft ?? 0),
  );
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
