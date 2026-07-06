# Appliq

An opportunity-tracking web app that helps students save, track, and follow through on hackathons, grants, research competitions, internships, scholarships, and fellowships — without missing the deadline that matters.

## Before you start

Read `CLAUDE.md` first. It's the source of truth for product context, brand system, tech stack decisions, and how this project should be worked on with Claude Code. `docs/` contains the full product brief.

## Getting set up

```bash
npm install
cp .env.example .env   # fill in your local values
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

## Project structure

```
appliq/
├── CLAUDE.md                 # project context for Claude Code — read this first
├── docs/
│   └── Appliq_Product_Brief.md
├── prisma/
│   ├── schema.prisma          # data model: users, opportunities, materials, reminders
│   └── seed.ts                # demo user + sample opportunities
├── app/                       # Next.js App Router (pages + server actions)
├── components/                # UI components (checklist, completion ring, …)
├── lib/                       # db client, auth stub, completion/urgency logic
├── tailwind.config.ts          # brand tokens live here
└── .env.example
```

## Build order

Follow the Product Pillars in `CLAUDE.md` Section 2, in order:

1. Document Checklist (the core wedge — per-opportunity Missing/In Progress/Ready materials)
2. Opportunity Pipeline (5-stage kanban: Saved → Applied → Interview → Offer → Rejected)
3. Smart Deadline Reminders (7 days / 3 days / morning-of)
4. Urgency System (hot ≤7d / warm ≤14d / cool 14d+)
5. Progress Dashboard
6. Add by Link (paste a URL, auto-extract deadline + requirements)

Discovery and Community Sharing (Pillars 7–8) are stretch goals — do not start on them until 1–6 are solid.
