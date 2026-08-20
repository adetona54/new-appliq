import {
  PrismaClient,
  OpportunityType,
  Stage,
  MaterialStatus,
  MaterialKind,
  ReminderChannel,
  ReminderStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { planReminders } from "../lib/reminders";

// Seeds a demo account plus realistic opportunities. Specific, not generic
// (CLAUDE.md §4): real program names, real document types, real people, spread
// across the three checklist states so the ring shows partial progress.
const prisma = new PrismaClient();

const DEMO_USER_EMAIL = "demo@appliq.app";

// DEV ONLY. Since auth landed, the demo user needs a password to be reachable
// through the real sign-in form. Never seed this against a real database.
const DEMO_USER_PASSWORD = "appliq-demo";

// Deadlines are relative to seed time so the urgency bands (hot/warm/cool) are
// demonstrable without editing dates by hand.
function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d;
}

const daysAgo = (days: number): Date => daysFromNow(-days);

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_USER_PASSWORD, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    // Reset the password on reseed so the documented dev login always works,
    // even for a demo row created before auth existed.
    update: { passwordHash, onboardedAt: new Date() },
    create: {
      email: DEMO_USER_EMAIL,
      passwordHash,
      name: "Amina Bello",
      school: "University of Lagos",
      fieldOfStudy: "Public Health",
      country: "Nigeria",
      // Pre-onboarded: this account already has opportunities, so the
      // first-run flow would be wrong for it.
      onboardedAt: new Date(),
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
      createdAt: daysAgo(21),
      // Stage history, so the dashboard's activity line has something true to
      // say. Saved three weeks ago, submitted two days ago — which is what
      // makes "you applied to 1 opportunity this week" correct rather than
      // decorative.
      stageEvents: {
        create: [
          { from: null, to: Stage.SAVED, createdAt: daysAgo(21) },
          { from: Stage.SAVED, to: Stage.APPLIED, createdAt: daysAgo(2) },
        ],
      },
      requiredMaterials: {
        create: [
          { label: "Personal statement", note: "650 words · final", status: MaterialStatus.READY },
          { label: "Academic transcript", note: "Certified copy from UNILAG registrar", status: MaterialStatus.READY },
          // Letters are seeded across the states lib/recommenders derives, so
          // the dashboard's "Letters" card is demonstrable without hand-editing
          // dates. This one is the failure mode the feature exists for: asked
          // in good time, still not delivered, and now past its own due date
          // with the application five days out.
          {
            label: "Recommendation — Prof. Okafor",
            status: MaterialStatus.IN_PROGRESS,
            kind: MaterialKind.RECOMMENDATION,
            recommenderName: "Prof. Okafor",
            recommenderEmail: "n.okafor@unilag.edu.ng",
            requestedAt: daysAgo(12),
            dueDate: daysAgo(9),
          },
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
      createdAt: daysAgo(4),
      // Genesis only — saved, not yet moved.
      stageEvents: { create: [{ from: null, to: Stage.SAVED, createdAt: daysAgo(4) }] },
      requiredMaterials: {
        create: [
          { label: "Leadership essay", note: "Draft 2 of 4", status: MaterialStatus.IN_PROGRESS },
          { label: "Networking essay", status: MaterialStatus.MISSING },
          { label: "Study-in-UK essay", status: MaterialStatus.MISSING },
          { label: "Career-plan essay", status: MaterialStatus.MISSING },
          // Chevening asks for two, and they're at different stages — the
          // reason a letter is a row rather than a checkbox on the application.
          {
            label: "Reference letter — academic",
            status: MaterialStatus.MISSING,
            kind: MaterialKind.RECOMMENDATION,
            recommenderName: "Prof. Okafor",
            recommenderEmail: "n.okafor@unilag.edu.ng",
            requestedAt: daysAgo(15), // past the nudge threshold
            dueDate: daysFromNow(5),
          },
          {
            label: "Reference letter — professional",
            status: MaterialStatus.MISSING,
            kind: MaterialKind.RECOMMENDATION,
            // Nobody picked yet — the state a student forgets they're in.
            recommenderName: null,
            dueDate: daysFromNow(5),
          },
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
      createdAt: daysAgo(1),
      // Genesis only — saved, not yet moved.
      stageEvents: { create: [{ from: null, to: Stage.SAVED, createdAt: daysAgo(1) }] },
      requiredMaterials: {
        create: [
          { label: "Project proposal", note: "Org: Prisma", status: MaterialStatus.IN_PROGRESS },
          { label: "CV", status: MaterialStatus.READY },
          { label: "GitHub portfolio link", status: MaterialStatus.READY },
          // Named but not yet asked — correct behaviour four weeks out, and
          // exactly the row that quietly rots if nothing tracks it.
          {
            label: "Referee — open-source mentor",
            status: MaterialStatus.MISSING,
            kind: MaterialKind.RECOMMENDATION,
            recommenderName: "Dr. Chidi Nwosu",
            dueDate: daysFromNow(14),
          },
        ],
      },
    },
  });

  // Two older applications that have travelled further. Without them every
  // funnel stage past Applied is empty and the chart demonstrates nothing —
  // and a student tracking 14 things (Amina, CLAUDE.md §3) always has some in
  // flight and some already lost.
  await prisma.opportunity.create({
    data: {
      userId: user.id,
      title: "MEST Africa Entrepreneurial Training Programme",
      type: OpportunityType.ACCELERATOR,
      organization: "MEST Africa",
      applicationUrl: "https://meltwater.org/",
      deadline: daysFromNow(9), // warm — interview scheduled
      stage: Stage.INTERVIEW,
      createdAt: daysAgo(45),
      stageEvents: {
        create: [
          { from: null, to: Stage.SAVED, createdAt: daysAgo(45) },
          { from: Stage.SAVED, to: Stage.APPLIED, createdAt: daysAgo(30) },
          { from: Stage.APPLIED, to: Stage.INTERVIEW, createdAt: daysAgo(9) },
        ],
      },
      requiredMaterials: {
        create: [
          { label: "Pitch deck", note: "12 slides · v3", status: MaterialStatus.READY },
          { label: "Founder bios", status: MaterialStatus.READY },
          { label: "Traction summary", status: MaterialStatus.IN_PROGRESS },
        ],
      },
    },
  });

  await prisma.opportunity.create({
    data: {
      userId: user.id,
      title: "DAAD EPOS Development-Related Postgraduate Course",
      type: OpportunityType.SCHOLARSHIP,
      organization: "DAAD",
      applicationUrl: "https://www.daad.de/en/",
      deadline: daysAgo(14), // already passed; terminal stage keeps it off the active list
      stage: Stage.REJECTED,
      createdAt: daysAgo(52),
      stageEvents: {
        create: [
          { from: null, to: Stage.SAVED, createdAt: daysAgo(52) },
          { from: Stage.SAVED, to: Stage.APPLIED, createdAt: daysAgo(40) },
          { from: Stage.APPLIED, to: Stage.REJECTED, createdAt: daysAgo(14) },
        ],
      },
      requiredMaterials: {
        create: [
          { label: "Motivation letter", status: MaterialStatus.READY },
          { label: "Two years' work experience proof", status: MaterialStatus.READY },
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
