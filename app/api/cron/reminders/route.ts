import { NextResponse } from "next/server";
import { MaterialStatus, ReminderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendReminderEmail } from "@/lib/reminder-email";

// Pillar 3 — reminder dispatcher. Meant to be hit on a schedule (Vercel Cron in
// prod; manually in dev). Sends every reminder whose fire time has arrived, then
// marks it SENT/FAILED so it never sends twice. Uses the [status, scheduledFor]
// index on reminders.
export const dynamic = "force-dynamic";

// Sends run sequentially, so give the function room beyond the 10s default
// (Vercel caps this at 60s on Hobby, higher on Pro). BATCH_LIMIT still bounds
// the work per run.
export const maxDuration = 60;

// Cap per run so a backlog can't blow the request budget; the next run drains
// the rest.
const BATCH_LIMIT = 100;

const APP_BASE_URL = process.env.APP_BASE_URL || "http://localhost:3000";

/**
 * Authorized when CRON_SECRET matches (Vercel sends it as `Authorization:
 * Bearer <secret>`; a `?secret=` query param is also accepted for manual runs).
 * If CRON_SECRET is unset the endpoint only works outside production, so a
 * forgotten secret can't leave an open sender in prod.
 */
function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (req.headers.get("authorization") === `Bearer ${secret}`) return true;
  return new URL(req.url).searchParams.get("secret") === secret;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const due = await prisma.reminder.findMany({
    where: {
      status: ReminderStatus.SCHEDULED,
      scheduledFor: { lte: now },
    },
    orderBy: { scheduledFor: "asc" },
    take: BATCH_LIMIT,
    include: {
      opportunity: {
        include: { user: true, requiredMaterials: true },
      },
    },
  });

  let sent = 0;
  let failed = 0;

  for (const reminder of due) {
    const opp = reminder.opportunity;

    // Guard: a reminder with no deadline (deadline cleared after scheduling) has
    // nothing to remind about — cancel it rather than send a broken email.
    if (!opp.deadline) {
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: ReminderStatus.CANCELLED },
      });
      continue;
    }

    const outstanding = opp.requiredMaterials
      .filter((m) => m.status !== MaterialStatus.READY)
      .map((m) => m.label);

    const result = await sendReminderEmail({
      to: opp.user.email,
      recipientName: opp.user.name || "there",
      opportunityTitle: opp.title,
      organization: opp.organization,
      deadline: opp.deadline,
      applicationUrl: opp.applicationUrl,
      outstandingMaterials: outstanding,
      opportunityUrl: `${APP_BASE_URL}/opportunities/${opp.id}`,
      now,
    });

    await prisma.reminder.update({
      where: { id: reminder.id },
      data: result.ok
        ? { status: ReminderStatus.SENT, sentAt: new Date() }
        : { status: ReminderStatus.FAILED },
    });

    if (result.ok) sent++;
    else failed++;
  }

  return NextResponse.json({
    ranAt: now.toISOString(),
    processed: due.length,
    sent,
    failed,
  });
}
