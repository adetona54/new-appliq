import { ReminderChannel, ReminderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { planReminders } from "@/lib/reminders";

// Pillar 3 — persistence side of reminders. Pure scheduling math lives in
// lib/reminders.ts; sending lives in the /api/cron/reminders route. This module
// is the only place that writes Reminder rows.

/**
 * Reconciles an opportunity's EMAIL reminders with its current deadline.
 *
 * Idempotent and safe to call after any create/deadline change:
 *  - cancels still-SCHEDULED email reminders (they're regenerated below), so the
 *    scheduled set always reflects the current deadline;
 *  - (re)creates the fixed 7d / 3d / morning-of windows that are still ahead of
 *    `now` — past windows (including any that already fired) are never recreated;
 *  - never touches SENT/FAILED rows, preserving send history.
 *
 * Returns how many reminders are now scheduled.
 */
export async function syncOpportunityReminders(
  opportunityId: string,
  now: Date = new Date(),
): Promise<number> {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: { deadline: true },
  });
  if (!opportunity) return 0;

  const planned = planReminders(opportunity.deadline, now);

  await prisma.$transaction(async (tx) => {
    await tx.reminder.updateMany({
      where: {
        opportunityId,
        channel: ReminderChannel.EMAIL,
        status: ReminderStatus.SCHEDULED,
      },
      data: { status: ReminderStatus.CANCELLED },
    });

    if (planned.length > 0) {
      await tx.reminder.createMany({
        data: planned.map((p) => ({
          opportunityId,
          channel: ReminderChannel.EMAIL,
          scheduledFor: p.scheduledFor,
          status: ReminderStatus.SCHEDULED,
        })),
      });
    }
  });

  return planned.length;
}
