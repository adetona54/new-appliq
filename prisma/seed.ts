import {
  PrismaClient,
  OpportunityType,
  Stage,
  MaterialStatus,
  ReminderChannel,
  ReminderStatus,
} from "@prisma/client";
import { planReminders } from "../lib/reminders";

// Seeds the demo user that getCurrentUser() stands in for until NextAuth lands
// (see lib/current-user.ts), plus realistic opportunities. Specific, not
// generic (CLAUDE.md §4): real program names, real document types, real people,
// spread across the three checklist states so the ring shows partial progress.
const prisma = new PrismaClient();

const DEMO_USER_EMAIL = "demo@appliq.app";

// Deadlines are relative to seed time so the urgency bands (hot/warm/cool) are
// demonstrable without editing dates by hand.
function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d;
}

async function main() {
  const user = await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    update: {},
    create: {
      email: DEMO_USER_EMAIL,
      name: "Amina Bello",
      school: "University of Lagos",
      fieldOfStudy: "Public Health",
      country: "Nigeria",
    },
  });

  // Idempotent reseed: clear this user's opportunities (materials cascade) so
  // `npm run db:seed` can be re-run cleanly.
  await prisma.opportunity.deleteMany({ where: { userId: user.id } });

  await prisma.opportunity.create({
    data: {
      userId: user.id,
      title: "Mastercard Foundation Scholars Program",
      type: OpportunityType.SCHOLARSHIP,
      organization: "Mastercard Foundation",
      applicationUrl: "https://mastercardfdn.org/all/scholars/",
      deadline: daysFromNow(5), // hot
      stage: Stage.APPLIED,
      requiredMaterials: {
        create: [
          { label: "Personal statement", note: "650 words · final", status: MaterialStatus.READY },
          { label: "Academic transcript", note: "Certified copy from UNILAG registrar", status: MaterialStatus.READY },
          { label: "Recommendation — Prof. Okafor", note: "Requested 18 Jun", status: MaterialStatus.IN_PROGRESS },
          { label: "Proof of citizenship", note: "International passport data page", status: MaterialStatus.IN_PROGRESS },
          { label: "Financial-need essay", status: MaterialStatus.MISSING },
        ],
      },
    },
  });

  await prisma.opportunity.create({
    data: {
      userId: user.id,
      title: "Chevening Scholarship 2026",
      type: OpportunityType.SCHOLARSHIP,
      organization: "Chevening / FCDO",
      applicationUrl: "https://www.chevening.org/scholarships/",
      deadline: daysFromNow(12), // warm
      stage: Stage.SAVED,
      requiredMaterials: {
        create: [
          { label: "Leadership essay", note: "Draft 2 of 4", status: MaterialStatus.IN_PROGRESS },
          { label: "Networking essay", status: MaterialStatus.MISSING },
          { label: "Study-in-UK essay", status: MaterialStatus.MISSING },
          { label: "Career-plan essay", status: MaterialStatus.MISSING },
          { label: "Two reference letters", note: "Prof. Okafor + line manager", status: MaterialStatus.MISSING },
          { label: "Bachelor's degree certificate", status: MaterialStatus.READY },
        ],
      },
    },
  });

  await prisma.opportunity.create({
    data: {
      userId: user.id,
      title: "Google Summer of Code",
      type: OpportunityType.INTERNSHIP,
      organization: "Google Open Source",
      applicationUrl: "https://summerofcode.withgoogle.com/",
      deadline: daysFromNow(28), // cool
      stage: Stage.SAVED,
      requiredMaterials: {
        create: [
          { label: "Project proposal", note: "Org: Prisma", status: MaterialStatus.IN_PROGRESS },
          { label: "CV", status: MaterialStatus.READY },
          { label: "GitHub portfolio link", status: MaterialStatus.READY },
        ],
      },
    },
  });

  // Pillar 3: schedule the fixed 7d/3d/morning-of email reminders for every
  // seeded opportunity with a deadline (mirrors syncOpportunityReminders, but
  // kept inline so the seed stays dependency-free and tsx-runnable).
  const opportunities = await prisma.opportunity.findMany({
    where: { userId: user.id },
    select: { id: true, deadline: true },
  });

  let reminderCount = 0;
  for (const opp of opportunities) {
    const planned = planReminders(opp.deadline);
    if (planned.length === 0) continue;
    await prisma.reminder.createMany({
      data: planned.map((p) => ({
        opportunityId: opp.id,
        channel: ReminderChannel.EMAIL,
        scheduledFor: p.scheduledFor,
        status: ReminderStatus.SCHEDULED,
      })),
    });
    reminderCount += planned.length;
  }

  console.log(
    `Seeded demo user ${user.email} with ${opportunities.length} opportunities ` +
      `and ${reminderCount} scheduled reminders.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
