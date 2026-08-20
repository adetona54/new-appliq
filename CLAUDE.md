# CLAUDE.md — Appliq

This file gives Claude Code persistent context on the Appliq project. It is loaded automatically at the start of every session. Keep it accurate and up to date — when a decision changes, update this file in the same PR.

---

## 1. Product Overview

**Appliq** is a web application that helps students — primarily undergraduates and graduate students — track and manage applications for opportunities: scholarships, fellowships, internships, accelerators, competitions, grants, and exchange programs.

**Core insight:** Students don't miss opportunities because they don't know about them — they miss them because they lose track of what's actually required (which document is done, which is missing) and forget to act before the deadline. Appliq is an organization and follow-through tool, not a discovery/aggregator tool. Discovery is a stretch goal, not the core wedge.

**The core wedge, specifically: the per-opportunity document checklist.** Every opportunity has its own checklist — personal statement, transcript, recommendation letters, proof of citizenship, CV, etc. — each in one of three states: `Missing`, `In Progress`, `Ready`. This is the headline feature and the thing that differentiates Appliq from a generic task manager or spreadsheet. Do not bury this behind the pipeline/dashboard views — it should be the first thing a new user experiences.

**Market positioning: Pan-African, not single-country.** Appliq is built for African students broadly — the landing page explicitly names Lagos, Accra, Nairobi, Kigali, Dakar, and Addis Ababa, and personas are drawn from Nigeria, Ghana, and Kenya. This supersedes the earlier "Nigerian university / UNILAG-anchor" framing. The underlying design constraint is unchanged and still applies broadly across these markets: **any feature decision should be checked against "does this still work for a mobile-first student on an inconsistent data connection?"** — that test just isn't limited to Lagos alone anymore.

**Full product brief:** see `docs/Appliq_Product_Brief.md` for background research and success metrics. Note: the brief's persona and market framing predates this repositioning — Sections 3 and 4 of this file are the current source of truth on target users and positioning; update the brief to match when it's next revised.

---

## 2. Product Pillars (build in this order)

1. **Document Checklist** — the core wedge. Per-opportunity list of required materials, each in state `Missing → In Progress → Ready`, with a completion percentage. Build this first and make it the centerpiece of the first usable version — not a secondary field on an opportunity record.
2. **Opportunity Pipeline** — track opportunities through a 5-stage kanban: `Saved → Applied → Interview → Offer → Rejected`. This replaced an earlier 4-stage model (`Saved → In Progress → Submitted → Result`) — do not reintroduce the old stage names.
3. **Smart Deadline Reminders** — browser push reminders at fixed intervals: **7 days out, 3 days out, morning-of**. Explicitly designed to avoid "11pm the night before" panic — spacing is a deliberate product decision, not just a default. Email/SMS/WhatsApp channels are a near-term extension of this, not a v1 requirement (see Tech Stack notes).
4. **Urgency System** — visual/color treatment tied to time-to-deadline: **hot** (≤7 days), **warm** (≤14 days), **cool** (14+ days). Applies consistently across the dashboard, pipeline cards, and reminder copy — the same thresholds everywhere, not re-derived per screen.
5. **Progress Dashboard** — at-a-glance home view: deadlines this week, documents ready, average readiness %, most-urgent opportunity, upcoming list. This is downstream of 1–4, not a separate data source.
6. **Add by Link** — paste a URL, Appliq extracts deadline and requirements automatically. Real feature, not a stretch goal, but sequence it after 1–5 are solid since it depends on having a real opportunity/checklist data model to populate.
7. **(Stretch) Discovery Layer** — curated/personalized opportunity feed. Do not start this until 1–6 are solid.
8. **(Stretch) Community Sharing** — organizers publish curated opportunity lists to members. Do not start until 1–6 are solid.

**Build order rationale:** data model → backend → frontend (using the landing page's design system as the visual anchor) → reminders/urgency logic, in that sequence. Reminders and urgency are the most operationally fiddly piece (timing logic, timezone handling, consistent thresholds across screens) — treat as their own isolated workstream, not a bolt-on at the end.

---

## 3. Target Users (build for these, in this priority order)

Personas are now grounded in the landing page's actual testimonial/persona set — use these names and situations as the concrete reference point when reasoning about a feature, rather than the more abstract personas in the original brief.

1. **Amina — final-year undergraduate, Lagos, Nigeria** (primary). Tracking 14 scholarship applications while finishing her thesis. Needs to know every document's status without opening 14 folders. Mobile-first, time-poor — design every flow assuming short mobile bursts between classes, not long desktop sessions.
2. **Kofi — Master's student, Accra, Ghana** (secondary). Pursuing PhD funding across 6 different international programs simultaneously. Needs one pipeline, one dashboard, one source of truth — this persona is the argument for the Progress Dashboard pillar.
3. **Fatima — early-career professional, Nairobi, Kenya** (secondary). Balancing a job while applying to fellowships and accelerators. Needs reminders timed right (7 days / 3 days / morning-of), not an 11pm-the-day-before panic — this persona is the argument for the Reminders + Urgency pillars.
4. **The Campus Community Organizer** (tertiary/expansion) — wants to share curated opportunity lists with a peer group. Justifies the Community Sharing stretch pillar — don't build for them before 1–6 are done.

---

## 4. Brand & Design System

> **Superseded notice:** this section previously described a dark indigo/electric-violet/Space-Grotesk identity from an early moodboard exploration. That direction is retired. The design below is sourced directly from the built landing page (`docs/Appliq Landing.html` — a React/Babel bundle) and is canonical. If you see the old violet/indigo palette referenced anywhere in old assets or conversation history, it's stale.

The product should feel like **an editorial, warm, high-stakes-aware companion** — closer to a well-designed print magazine than a SaaS dashboard. Confident serif display type, warm paper tones, and a single loud accent color (lime) used sparingly for emphasis and action.

### Design principles (apply to every UI decision)
- **Editorial, not corporate-SaaS.** Serif display headlines with italic emphasis words, generous whitespace, magazine-style section tags (small caps, mono font) — not rounded corporate cards.
- **Document-first.** The checklist (Missing/In Progress/Ready) is the product's signature interaction. Any new feature should ask "does this make the checklist more central, or does it compete with it for attention?"
- **Urgency is honest, not decorative.** The hot/warm/cool color system exists to make time-to-deadline legible at a glance — apply it consistently, don't invent new urgency treatments per screen.
- **Specific, not generic.** Real program names, real document types, real cities — "Chevening," "personal statement," "Nairobi" — never generic placeholder copy like "Opportunity #1" or "Document A."
- **Warm, not saccharine.** The tone is competent-friend, not cheerleader. Copy is direct and a little wry ("Three days isn't three weeks") rather than exclamation-point enthusiasm.

### Color palette
| Name | Hex | Usage |
|---|---|---|
| Paper (cream) | `#F4EFE6` | Primary light background |
| Ink | `#16140F` | Primary dark background / dark section fills, primary text on paper |
| Lime | `#C7F23C` | The one loud accent — primary CTAs, progress rings, "ready" states, key numerals. Used the way the old moodboard reserved neon lime: sparingly, for action/emphasis, never as decoration. |
| Coral | `#FF6A4D` | Urgency/"hot" states, secondary accent blocks |
| Lilac | `#C9B8FF` | Secondary accent — "saved" pipeline stage, tertiary feature blocks |
| Sky | `#9BD4FF` | Tertiary accent — used sparingly (e.g. "final round" tags) |
| Butter | `#FFD86B` | Secondary accent — "applied" pipeline stage, warm-urgency states |
| Muted ink | `#6B655A` | Secondary text, captions, metadata on paper background |

### Typography
> **Changed again in the sidebar/typography pass — third iteration, and this one retires the serif idea itself, not just the faces.** Geist + Instrument Serif + JetBrains Mono → Fraunces + Manrope + IBM Plex Mono → **Outfit + Inter**. Researched against the references PM named: `ecdatabase.org` runs Outfit + Inter, `schoolhouse.world` runs Inter throughout, and **neither uses a serif display face or mono for UI**. Two font families now, not three.

- **Outfit** — display: headlines, key numerals, the wordmark. Geometric sans. It sets loose by default at display sizes, so `.font-display` applies `letter-spacing: -0.02em` globally — individual headlines shouldn't need `tracking-tight`.
- **Inter** — everything else: body copy, UI, *and* labels.
- **There is no serif and no monospace in the product.** The Tailwind tokens are named for the role — `font-display`, `font-sans`, `font-label` — precisely so `font-serif`/`font-mono` can't come back as lies. What makes a label a label is uppercase + letter-spacing, not a different typeface.

**The emphasis device (`<em>` inside a headline) is re-cut, not dropped.** The old device was an italic word — Fraunces' trick, and Outfit has no italic (browsers fake one by slanting, which looks broken at display sizes). The emphasised word now gets a **lime highlighter swipe** behind it, implemented once in `app/globals.css` as `.font-display em`. Keep using `<em>` in headlines; don't invent per-screen emphasis treatments. For the same reason **nothing in the app uses `italic`** — neither loaded face ships a true italic, so it would always be synthesised.

### Color usage (poster language)
> Also from the redesign pass: the accents stopped whispering. Where earlier screens tinted at 20–50% opacity, the current language is **filled accents with 1.5px ink borders** — solid coral/butter/lilac urgency pills, lime/lilac/butter stat cards, ink-dark spotlight blocks, hover states that lift (`translate −2px` + hard offset shadow `4px 4px 0 ink`). Keep opacity tints for large surfaces only; anything that signals (badges, pills, segments, dots) is filled and bordered. `UrgencyBadge` is the shared implementation — don't restyle urgency per screen.

### Iconography
> Added in the sidebar-navigation pass (PM call: "don't use AI-looking icons").

**Phosphor Icons (`@phosphor-icons/react`) at `weight="bold"`, and nothing else.** No hand-rolled SVG glyph sets, no thin-stroke generic icon look. Bold weight is the rule because its stroke matches the 1.5px ink borders the poster language already uses — icons read as part of the system, not as decoration bolted on.

Rules:
- **Import from `@phosphor-icons/react/ssr` in server components** — it ships plain SVG with no client boundary, so navigation chrome costs zero JS. Only import from the root (client) entrypoint inside a component that is already `"use client"`. The `Icon` *type* lives at `@phosphor-icons/react/lib`, not in the `/ssr` barrel.
- Icons never appear alone where a label would do. The product's voice is typographic; an icon accompanies text, it doesn't replace it — the exception is a genuinely universal control in a tight space (the mobile bar's `Plus`/`SignOut`), which then needs an `aria-label`.
- Pick the icon that says what the thing *is*, not a generic stand-in: the applications list uses `ListChecks` because the checklist is the wedge, not a generic list glyph.
- Emoji and text symbols already in use (`·` `◐` `✓` `✕` `!`) stay as they are. They're type, not iconography, and the three-state status pill is deliberately typographic.

### Charts
> Added with the dashboard charts. **Load the `dataviz` skill before writing any chart code** — these are the project-specific parameters, not a substitute for it.

**The brand palette is not a chart palette, and swapping one for the other is a real bug, not a style choice.** The pastels (lime/coral/lilac/sky/butter) are built to sit *behind ink text inside a bordered pill*. Measured as chart fills on the cream surface they score 1.1–1.6:1 contrast at lightness 0.82–0.90 — they fail every check a categorical palette must pass. Chart marks therefore use their **own validated tokens** in `app/globals.css` (`--color-chart-*`, `--color-funnel-*`), which are darker steps of the same hues.

- **Run `scripts/validate_palette.js` before changing any chart colour. Never eyeball CVD safety.** The current values are what came out of iterating against it: the two-series pair separates at ΔE 31.8 (protan), and the first attempt — reusing the stage pills — failed outright.
- **Check `--pairs all`, not just adjacent.** Adjacent-only passed while amber↔yellow-green sat at ΔE 2.7 under protanopia.
- **Stage is ordinal, so the funnel is a sequential single-hue ramp** ordered by *pipeline position*, never by value — shading bars darker-where-bigger is a value-ramp on categories and reads as meaning that isn't there. `REJECTED` is achromatic and sits below a rule: it's the pipeline's exit, not a fifth stage competing for attention.
- **No borders on marks.** House style is 1.5px ink borders, but a stroke around a mark is data-weight ink that isn't data — the 2px surface gap does the separating. The *card* keeps its border; the bars don't get one.
- **Nothing is gated behind hover.** Direct labels plus a `<details>` table view carry every value, which is also why both charts are server components costing **zero JS** — the hover layer is CSS-only, which matters on the connections these students are on.

### Tone/mood keywords
Editorial · High-stakes-aware · Document-obsessed · Pan-African · Quietly competent · Direct, a little wry

### Recurring UI patterns worth reusing
- **App shell** — `components/AppShell.tsx` is the chrome every signed-in view sits inside: the fixed 240px left rail (`SideNav`) at `sm:`+, a compact sticky bar below `sm:`, and `BottomNav` in the thumb zone. Pages render *only* their headline and content; alerts, "New application" and sign-out live in the shell, once. Pages pass `active` explicitly — the house convention, no client-side `usePathname`. Adding a top-level view means editing `SideNav`'s `ITEMS` and `BottomNav`'s, not touching page headers.
- **Completion ring** — circular progress indicator (SVG) showing % of documents ready, used in the hero and dashboard.
- **Status pill / row states** — `Missing` (·), `In Progress` (◐), `Ready` (✓) as both an icon and a text pill; this three-state pattern should be the standard for any binary-feeling status in the product (don't default to boolean checkboxes where this pattern applies).
- **Sticker callouts** — small rotated badge elements on the hero ("9,400+ opportunities," "Free for students") — marketing-surface only, not for in-app UI.
- **Ticker strips** — horizontally scrolling marquee of opportunity types / cities — marketing-surface only.

### Assets
- Landing page (canonical design source): `docs/Appliq Landing.html`
- Full product brief: `docs/Appliq_Product_Brief.md` (note: positioning/persona sections there are now superseded by Sections 1 and 3 of this file — see the notice in Section 1)
- Retired: the original violet/indigo moodboard — kept in history for reference only, not to be used for new work

---

## 5. Tech Stack

> Status: **proposed, pending team ratification.** Claude Code should follow this stack unless the team has explicitly changed it here first — update this section in the same PR as any stack decision, don't let it drift out of date.

- **Frontend:** React + Next.js, TypeScript. Chosen for continuity with the existing landing page approach and for server-side rendering benefits on slower connections.
- **Styling:** Tailwind CSS v4, themed with the brand tokens from Section 4 (paper, ink, lime, coral, lilac, sky, butter; Outfit + Inter). Tokens live in the **`@theme` block in `app/globals.css`** — there is no `tailwind.config.ts` any more (see §6a for why). Extend that block; never inline a hex in a component.
- **Backend:** Next.js **Server Actions** for mutations, with server components reading directly via Prisma; split into a standalone Node/Express service only if/when it outgrows the monolith. *(Decision, Pillar 1: chose Server Actions over the originally-stated "API routes" — they give `useOptimistic` status updates with far less boilerplate, which matters for instant checklist feedback on shaky connections. Add a REST route handler only where a non-browser client genuinely needs one.)*
- **Database:** PostgreSQL, accessed via Prisma ORM. Data is relational (users → opportunities → stages → reminders) — do not switch to a document store without a documented reason.
- **Auth:** NextAuth.js (Auth.js v5) — **installed and live** (`next-auth@5.0.0-beta`, `@auth/prisma-adapter`, `bcryptjs`). Email/password + optional Google OAuth, JWT sessions (the Credentials provider can't use database sessions). `getCurrentUser()` remains the single choke-point. Requires `AUTH_SECRET`. See §6a for the Edge-runtime split.
- **Notifications infrastructure:**
  - Push: OneSignal — v1 requirement. Browser push at the fixed 7-day / 3-day / morning-of cadence defined in Pillar 3.
  - Email: Resend or SendGrid — v1, as a reliable fallback/duplicate channel to push.
  - SMS/WhatsApp: Twilio (WhatsApp Business API) — near-term extension, not blocking v1. Still the realistic long-term channel for lower-connectivity, WhatsApp-habituated users across the target markets (Nigeria, Ghana, Kenya, and beyond).
- **Hosting/infra:** Vercel (frontend + API routes), Supabase or Railway (managed Postgres).

**Rationale for future reference:** Firebase/Firestore and MongoDB were considered and rejected — the core data model is relational, and reporting against the success metrics in Section 10 (activation, retention, deadline-save rate) is materially easier in SQL. A native mobile app (React Native) was also considered and deferred — the brief specifies mobile-first *web*, not native; revisit only if push reliability or offline support becomes a hard blocker.

---

## 6. Repository Structure

```
appliq/
├── CLAUDE.md                ← this file
├── README.md
├── package.json             ← Next.js app at repo root; scripts live here
│                            (no tailwind.config.ts — brand tokens live in app/globals.css @theme)
├── .env.example             ← copy to .env; see Section 6a for required vars
├── docs/
│   ├── Appliq_Product_Brief.md
│   └── Appliq Landing.html   ← canonical design source (React/Babel bundle)
├── prisma/
│   ├── schema.prisma         ← the data model (see Section 6b) — read this before touching data logic
│   └── seed.ts               ← demo user + realistic opportunities (`npm run db:seed`)
├── app/                      ← Next.js App Router (pages + server actions)
│   ├── layout.tsx            ← root layout, brand fonts
│   ├── page.tsx              ← home = opportunity list (readiness-first)
│   ├── pipeline/page.tsx     ← Pillar 2 kanban board (tap-to-move)
│   └── opportunities/
│       ├── actions.ts        ← server actions, all mutations (Pillars 1–2)
│       ├── new/page.tsx      ← create-opportunity form
│       └── [id]/page.tsx     ← opportunity detail — the checklist centerpiece
├── components/               ← UI (AppShell, SideNav, BottomNav, CompletionRing, Status/Stage Pill+Control, ChecklistPanel, PipelineBoard/Card, dash/* incl. ActivityChart + PipelineFunnel, …)
└── lib/                      ← db (Prisma singleton), current-user, completion, urgency, pipeline, recommenders, activity, format
```

There is **no `backend/` directory** — per Section 5 the backend is Server Actions + Prisma inside the Next app, not a separate service. The app uses the **standard root-level layout** (`app/`, `components/`, `lib/` at the repo root), not a `frontend/` subdir — Next resolves `app/` relative to `package.json`. Tailwind's `@source` globs (in `app/globals.css` — there is no `content` array, since there is no JS config) and the `@/*` path alias both point at the repo root.

---

## 6a. Commands & Current State

**Stack versions (bleeding edge — match them):** Next.js 15, React 19, Prisma 6, Tailwind CSS 4, Vitest 2. (NextAuth 5 is planned but not yet installed — see Section 5.) When adding code or looking up APIs, target these majors, not older ones — v4/v5 configs differ substantially from v3/v4.

```bash
npm install
cp .env.example .env            # then fill in real values (DATABASE_URL is required)
npm run prisma:generate         # regenerate the Prisma client after any schema.prisma change
npm run prisma:migrate          # create/apply a dev migration (prisma migrate dev)
npm run db:seed                 # demo user + sample opportunities (prisma/seed.ts)
npm run dev                     # Next.js dev server on :3000
npm run build                   # production build
npm run lint                    # next lint (ESLint 9 / eslint-config-next)
npm run test                    # Vitest (unit tests for pure lib/ logic)
npm run prisma:studio           # browse the DB in Prisma Studio

# Pillar 3 — fire the reminder dispatcher by hand in dev (prod runs it on Vercel
# Cron daily at 08:00 UTC, configured in vercel.json). With CRON_SECRET unset the
# endpoint is open outside production; with it set, pass ?secret= or a Bearer header.
curl "http://localhost:3000/api/cron/reminders"
```

**Test harness = Vitest** (introduced with Pillar 1). `npm run test` runs unit tests for the pure `lib/` modules (`completion`, `urgency`, `pipeline`, `reminders`, `reminder-email`) — no DOM/React setup, kept deliberately light. Co-locate tests as `*.test.ts` next to the code. React-component/E2E testing arrived with the mobile design pass (below). **Gotcha:** Vitest does not read `tsconfig.json` `paths`, so the `@/*` alias is declared separately in `vitest.config.ts` — without it, any `lib/` module importing a sibling via `@/lib/...` fails to load under test, which quietly caps what is testable. Keep the two in sync.

**Rendered-page testing = Playwright** (`npm run test:e2e`, spec in `e2e/`, config in `playwright.config.ts`). Two projects — Pixel 7 (phone) and 1280×800 (desktop) — plus an auth setup (`e2e/auth.setup.ts`) that signs in the seeded demo user once and shares the session via storageState in the home directory. It reuses a running dev server on :3000. The enforced invariant: **no horizontal overflow on any route at phone width** — keep it green; it's the contract the mobile design pass established. Screenshots land in `e2e/screenshots/` every run (dashboard, list, pipeline, and the checklist). Spec files are `.spec.ts` so vitest's `lib/**/*.test.ts` glob can't collide.

**Run E2E against a production build, not `npm run dev`.** `next dev` compiles each route on first hit and blows the 30s test timeout — a full suite took 2.2 hours and failed ten tests spuriously; the same suite against `next start` runs in ~50s. Two gotchas that cost real time: `next start` on localhost needs `AUTH_TRUST_HOST=true` or every auth call fails `UntrustedHost`, and because `reuseExistingServer: true`, a *stale* server left on :3000 will silently serve an old build while a new `next start` dies with `EADDRINUSE` — erratic, moving failures are the symptom. Kill everything on :3000 and confirm the port is free before starting one. Assertions that read computed styles (`display`, visibility across `sm:`) must `waitForLoadState("load")`; `domcontentloaded` can precede the stylesheet.

**Current state:** Pillars 1 (Document Checklist + opportunity CRUD, now including recommender tracking — see the sidebar pass below), 2 (Opportunity Pipeline — a 5-stage `/pipeline` kanban with tap-to-move, optimistic + persisted), 4 (Urgency — `lib/urgency.ts` + `UrgencyBadge`, applied consistently everywhere) and 5 (Progress Dashboard at `/dashboard`, now the "Home" tab) are built and verified end-to-end against live Postgres.

**Auth is real.** NextAuth v5 (`auth.ts` + `auth.config.ts`), email/password via Credentials plus optional Google OAuth, JWT sessions, routes gated by `middleware.ts`. The config is split in two on purpose: **middleware runs on the Edge runtime where Prisma cannot run**, so `auth.config.ts` must never import `lib/db`. `getCurrentUser()` is still the single identity choke-point; `requireOnboardedUser()` adds the first-run gate (it lives in app code, not middleware, because `onboardedAt` is a DB column). Dev login after `npm run db:seed`: `demo@appliq.app` / `appliq-demo`.

**Onboarding** is a three-step server-rendered flow at `/welcome` (intro → first opportunity → starter documents) that ends on the checklist itself, not a dashboard. Starter document sets per opportunity type live in `lib/material-templates.ts` — a test asserts every `OpportunityType` has a non-empty set, so adding a type to the schema without a template fails the suite.

**Pillar 6 (Add by Link) is DONE — the extraction strategy question (§9.6) is closed.** Decided by measurement, not opinion: a 44-page frozen corpus of real programme pages (`docs/spike/corpus/`, labels in `labels.json`), a harness (`npx tsx scripts/spike-run.ts`), and a write-up (`docs/spike/results.md`). What ships: **generic heuristics** (`lib/deadline-heuristics.ts` — closing-keyword sentences, trap-word demotion, explicit-year-beats-inferred, stale-refusal) feeding deadline + required-materials into the confirm form, with the **evidence sentence shown next to every found deadline** (the trust device). Multi-deadline pages (per-institution tables) ask the student to pick; stale dates are refused, never prefilled. Per-programme rules measured at zero marginal value and were **not built** — don't re-propose without new corpus data. The **LLM leg** (`lib/llm-extract.ts`) is implemented but off by default (`EXTRACTION_LLM_*` env, any OpenAI-compatible endpoint): the model never sees a URL, and every date it returns must be evidence-anchored (quote exists on the page AND parses to the same ISO day) or it's discarded. Not yet measured — no key in env; measure with the same harness and the same ≤2% wrong-but-confident threshold before enabling. **Key corpus finding:** only ~11% of real pages state a deadline in static HTML (Chevening/CSC/Gates render dates client-side) — coverage is a *fetching* problem (JS rendering), not a parsing one; that's the recorded follow-up, not built. **`lib/link-safety.ts` is still the SSRF gate** — every fetch, heuristic or model-assisted, goes through it (it resolves DNS and rejects private/loopback/link-local/cloud-metadata addresses; hostname checks alone don't survive DNS rebinding).

**Pillar 3 is half-shipped on purpose — email only, no push yet.** What exists: fixed 7d/3d/morning-of scheduling (`lib/reminders.ts`, pure and `now`-injectable), persistence via the idempotent `syncOpportunityReminders()` (`lib/reminder-service.ts` — the only writer of `Reminder` rows), a `CRON_SECRET`-gated dispatcher at `/api/cron/reminders` that marks each row SENT/FAILED so nothing sends twice, and an editable deadline (`DeadlineControl` + `updateDeadline`) that reconciles the scheduled set on every change. Sending is Resend. **Deliberate layering — keep it:** scheduling math (`reminders.ts`) / persistence (`reminder-service.ts`) / sending (the route) stay separate.

**In-app notifications (first slice, Pillar 3 adjacent).** A bell on the dashboard header with an unread count and a feed of deadline alerts: overdue/today/3d/7d bands, derived from live data — **state, not events** (`lib/notifications.ts`, pure: band math + expected-set diffing with tests; `lib/notification-service.ts`, the only writer of `Notification` rows, same layering as reminders). The dashboard calls `syncNotifications()` before reading, so the feed is at most one visit stale and self-heals after outages; escalations (7d→3d→today→overdue) clear `readAt` so they re-surface. Display fields are joined at render, never snapshotted — the feed can't show a stale programme name. Rows are unique per (user, opportunity). Only user mutation: mark-all-read (optimistic in `components/dash/NotificationBell.tsx`). Pills follow the shared urgency scale (coral = hot bands, butter = 7d) — no private colour language.

**Open decision, do not resolve in code:** Section 5 lists OneSignal *browser push* as the v1 requirement with email as the fallback; what shipped is the fallback only. The argument for staying email-first is that push on Android Chrome is least reliable exactly when a student is on a bad connection, while email survives being offline for a day. That's a positioning change to Section 5 and needs PM sign-off before either channel is built further.

**Sidebar navigation + recommender tracking (shipped after in-app notifications).** Two changes in one pass, both PM-directed.

*Navigation.* Desktop is now a fixed 240px left rail (`components/SideNav.tsx`) instead of the header capsule; `ViewNav` and `SignOutButton` are **deleted**, not deprecated. `components/AppShell.tsx` is the shell every signed-in view wraps itself in — it owns the rail, the compact mobile top bar, `BottomNav`, and the `<main>` element (pages pass `width`, one of `3xl`/`5xl`/`6xl`). Page headers are now *only* a headline: alerts, "New application" and sign-out live in the shell once. It's a wrapper component rather than a route-group layout on purpose — pages pass `active` explicitly (no client-side `usePathname`), and an `(app)/` group would have rewritten the `@/app/opportunities/actions` import across five components for no behavioural gain. Icons are Phosphor (§4 Iconography). The bell renders twice — once per breakpoint container, exactly one visible — the same "one DOM, two layouts" trade `ChecklistItem` already makes.

*Recommender tracking (researched against Huntr/Teal/Going Merry/grad-school trackers).* Recommendation letters are the one checklist item the student can't finish themselves, so they get first-class state instead of being a document with a hopeful note. `lib/recommenders.ts` is pure and `now`-injectable (same discipline as `urgency`/`reminders`): it derives `UNASSIGNED → NOT_ASKED → WAITING → NUDGE → OVERDUE → RECEIVED` from `kind`/`recommenderName`/`requestedAt`/`dueDate`/`status`, suggests a due date `LETTER_LEAD_DAYS` (14) *before* the application deadline, and flags a chase after `NUDGE_AFTER_DAYS` (10). `buildLetterWatch()` feeds the dashboard's `LetterWatch` card. **`buildAttention()` deliberately excludes letters** — they'd otherwise double-count across both cards and file "chase your professor" under work you can finish tonight; a test pins this. `kindForLabel()` in `lib/material-templates.ts` is the single classifier used by onboarding, Add-by-Link and the add-document form (which auto-follows what you type until you override it), so a label classifies identically wherever it enters; it's conservative on purpose — "Motivation letter" and "Cover letter" are documents. One-tap `markRecommenderRequested()` is idempotent: the nudge clock runs from the *first* ask.

**Stage history + the dashboard activity line (shipped with the typography pass).** `Opportunity.stage` is a snapshot — it says where an application is, never when it got there — and `updatedAt` is not a substitute (editing a deadline bumps it as much as submitting does). So `StageEvent` is an **append-only** history table (§6b), written in a transaction alongside every stage change in `updateStage()`, plus a genesis row (`from: null → SAVED`) at creation in *both* creation paths (`app/opportunities/actions.ts` and `app/welcome/actions.ts` — history that starts only when a student uses one of the two forms has a hole in it). A no-op stage tap writes nothing. `lib/activity.ts` is pure and `now`-injectable: it counts saves/applications/interviews/offers in a 7-day window and renders one sentence. Three rules encoded in tests and easy to get wrong: **the genesis event is not activity** (an opportunity existing ≠ work done this week), **an opportunity created straight into `APPLIED` is a save, not an application** (otherwise importing finished work inflates the headline), and **`REJECTED` is not forward progress** despite sitting last in `STAGE_ORDER` for layout reasons. A migration backfills a genesis row per existing opportunity dated at its `createdAt` — deliberately recording only the knowable fact (everything starts `SAVED`) and inventing no later moves, so it can under-report history but never over-report it. **Copy rule: no motivational filler.** A quiet week says "Nothing moved this week," not encouragement the student didn't earn and can't act on.

**Dashboard charts (`ActivityChart`, `PipelineFunnel`).** Two charts, both downstream of existing data — the 8-week activity columns read the same `StageEvent` history as the greeting sentence (one fetch, sized by `CHART_WEEKS`, so the two can never disagree), and the funnel is a snapshot via `countByStage()`. Colour rules and the validator requirement are in §4 Charts. **What was deliberately NOT built: a readiness-over-time chart.** `RequiredMaterial` has no status history, and `updatedAt` moves on any edit — the line would look authoritative and be wrong. That needs a `MaterialEvent` table first; don't fake it from `updatedAt`.

**Onboarding is four steps, and step 2 is optional by construction.** `/welcome` → `/welcome/profile` (school, field of study, country) → `/welcome/opportunity` → `/welcome/checklist/[id]` → the checklist itself. The profile step fills `User.school/fieldOfStudy/country`, columns that existed from the first migration and were collected nowhere. **Every field is optional and "Skip this" is as prominent as "Continue"** — activation is a tracked metric (§10) and this screen sits between a new user and the checklist that makes them stay; it earns its slot only by being genuinely skippable. If it ever starts gating progress, move it *after* the payoff rather than making it required. `/welcome` now redirects onboarded users to `/dashboard` (it previously didn't, so re-visiting walked you through again and created a second "first" opportunity). `/welcome/profile` is deliberately left unguarded so it can double as a profile editor until there's a settings page. **Not built: reminder preferences** — there's no per-user preference column, and the push-vs-email question is still an open PM decision (see below); adding a preferences UI would quietly pre-resolve it.

**Auth: Google is already built; Apple is blocked on an account, not on code.** `components/AuthForm.tsx` renders "Continue with Google" and `auth.config.ts` registers the provider — both gated on `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` being present, because Auth.js throws at init on a provider with missing credentials. Setting those two env vars turns it on with **zero code changes**; don't re-implement it. Apple Sign In needs a paid Apple Developer Program membership, a Services ID and a signed key, so it can't be built or tested from this repo alone — raise it with PM before starting.

**Mobile design pass (shipped after Pillar 6):** the app is mobile-first in fact, not just intent. Navigation is a sticky bottom tab bar (`components/BottomNav.tsx`) below `sm:` with the header capsule (`ViewNav`) above; the pipeline renders as a stage-grouped vertical list below `sm:` (same `groupByStage` data, sticky stage headers, collapsed empty stages) and the unchanged kanban above; checklist rows reflow so the document label owns the width with a thumb-sized controls row; touch targets ≥40px throughout with `active:` feedback; `app/layout.tsx` exports `viewport` with `viewportFit: cover` for safe-area insets. House convention: the `sm:` breakpoint only — don't introduce `md:`/`lg:` without a reason stronger than convenience.

**Not yet done:** browser push (Pillar 3's other half — see the open decision above) and stretch Pillars 7–8. Pillar 6 follow-ups (JS rendering for client-side pages, deadline re-checking, PDF text) are recorded in `docs/spike/results.md` as future spikes, not committed work. Running the app end-to-end requires a reachable Postgres (`DATABASE_URL`) plus `prisma:migrate` + `db:seed`; the schema uses PG enums so there's no SQLite fallback. **Note `db:seed` deletes the demo user's opportunities** — pass `--skip-seed` to `prisma migrate dev` if you have hand-made data you care about. **Dev gotcha:** don't run `npm run build` while `npm run dev` is running — they share `.next` and the build clobbers the dev server's chunks (404s); restart dev + clear `.next` if it happens.

**Brand tokens live in `@theme`, not a JS config — and this was a real bug, not a preference.** `tailwind.config.ts` is **deleted**; `app/globals.css` declares the palette and font roles in an `@theme` block. The reason: Tailwind v4's `@config` (v3-compat) path inlines theme values directly into utilities (`.bg-lime{background-color:#c7f23c}`) and **never emits the `--color-*` custom properties**. So every hand-written `var(--color-*)` silently resolved to nothing — `body { background-color: var(--color-paper) }` was dead (masked by the `bg-paper` utility on `<body>`, which is why nobody noticed) and `font-family: var(--font-sans)` fell through to Tailwind's preflight system stack, meaning **body copy was never actually rendering in the brand font**. `@theme` generates the utilities *and* emits the variables, so tokens work in both worlds from one declaration. Do not reintroduce `tailwind.config.ts` or `@config`. Note the naming split this forces: next/font declares faces as `--font-outfit`/`--font-inter`, and the *role* tokens (`--font-display`/`--font-sans`/`--font-label`) point at them — a face and a role must never claim the same custom property.

**Tailwind gotcha (cost a build to find):** `app/globals.css` uses `@import "tailwindcss" source(none)` + explicit `@source` globs. Automatic source detection walks the whole git root — which for this repo is the *user's home directory* — and compiled class-looking text from arbitrary files (the spike corpus's frozen marketing pages broke css-loader with `Can't resolve './&'`). Keep the explicit sources; don't reintroduce `theme()` calls either (Tailwind 4.3's compat path emits the same unresolvable import).

**Required env vars** (`.env.example`): `DATABASE_URL` (Postgres) is required for any DB work. `APP_BASE_URL` builds the links in outgoing email — it must match the port dev actually serves on (3000), or every dev reminder link is dead. Pillar 3 also uses `RESEND_API_KEY` (sending; unset = emails are skipped with a warning, never an error), `CRON_SECRET` (guards the dispatcher; unset = refuses to run in production), and the dev-only `REMINDER_FROM_EMAIL` / `REMINDER_TEST_RECIPIENT` (the Resend sandbox only delivers to the account owner). `NEXTAUTH_*` matter once auth lands; `GOOGLE_CLIENT_ID/SECRET` (OAuth), `ONESIGNAL_APP_ID/API_KEY` (push), and `TWILIO_*` (SMS/WhatsApp) are only needed once you touch those integrations. Pillar 6's optional LLM enrichment uses `EXTRACTION_LLM_BASE_URL/API_KEY/MODEL` (any OpenAI-compatible endpoint) — unset means pure heuristics, which is the measured default.

---

## 6b. Data Model (prisma/schema.prisma)

The schema is the architectural anchor and encodes several product invariants as comments — read it before writing any data-layer code. Key relationships and rules:

- **`User → Opportunity → { RequiredMaterial, Reminder }`**, all cascade-deleted from the parent. `passwordHash` is nullable to allow OAuth-only accounts.
- **`RequiredMaterial` is Pillar 1 (the core wedge).** Its `status` is the three-state `MaterialStatus` enum (`MISSING / IN_PROGRESS / READY`) — never collapse it to a boolean `completed`. Completion % is computed from these, not stored.
- **`RequiredMaterial.kind` (`MaterialKind`: `DOCUMENT | RECOMMENDATION`) is the recommender-tracking discriminator.** A letter is a required material and stays on the same checklist — it is *not* a separate model or a separate panel, because splitting it out would put the wedge in competition with itself. `RECOMMENDATION` rows carry `recommenderName / recommenderEmail / requestedAt / dueDate`; all four are null on `DOCUMENT` rows and are cleared on conversion (see `recommenderFields()` in `app/opportunities/actions.ts`) — invisible state that silently changes behaviour is worse than a retyped name. `dueDate` is the *letter's* deadline, deliberately distinct from `Opportunity.deadline`: a recommender who delivers on the application deadline delivered late.
- **`Opportunity.stage`** is the 5-stage `Stage` enum (`SAVED / APPLIED / INTERVIEW / OFFER / REJECTED`). There is deliberately **no separate outcome field** — `OFFER`/`REJECTED` are terminal stages. Do not reintroduce the retired 4-stage model.
- **`StageEvent` is append-only stage history** (`from` nullable for the genesis row, `to`, `createdAt`). Rows are written when a stage changes and **never updated or deleted** except by cascade — a history you can rewrite is not history. `updateStage()` is the only writer, and it writes the event and the stage change in one transaction: a stage change with no event is invisible to `lib/activity.ts` forever, and an event with no change is a lie.
- **Urgency (hot/warm/cool) is derived at query time from `deadline` — there is no `urgency` column.** Compute it from the thresholds in Section 2, Pillar 4; keep those thresholds in one shared helper so every screen agrees.
- **`fundingValue` is a `String`** on purpose (values vary: "$5,000", "Full tuition").
- **Pillars 6–8 (Add by Link, Discovery, Community Sharing) are intentionally not modeled.** Do not add speculative tables/columns for them until scoped.

After editing `schema.prisma`, always run `npm run prisma:generate` (and `prisma:migrate` for schema changes) so the client stays in sync.

---

## 7. Coding Conventions

> Fill in with team-agreed standards. Suggested starting points:

- Prefer small, focused PRs per feature over large multi-feature branches.
- Every feature branch should map to one Product Pillar or one clearly scoped sub-task within a pillar.
- Write tests alongside feature code, not as a follow-up task.
- Commit messages should reference which Pillar (1–6) the change belongs to.

---

## 8. Working with Claude Code on This Project

- **One feature or one bug per session.** Run `/clear` between unrelated tasks to avoid context degradation over long sessions.
- **Write decisions to files, not just chat.** If an architectural decision is made mid-session (e.g., "we're using Postgres, not Mongo"), it must be added to this file or a `docs/decisions.md` log in the same session — conversation history does not persist, this file does.
- **Use git as the checkpoint.** Claude Code should open a branch and PR per feature so design/PM can review before merge — don't treat a single long session as the final word on a feature.
- **Reference the design system, don't re-describe it.** When asking Claude Code to build UI, point to Section 4 of this file rather than re-explaining brand tone each time.
- **Check against the origin-market constraint.** For any feature involving connectivity, notifications, or device assumptions, explicitly verify it still works for a mobile-first student on an inconsistent connection.

---

## 9. Open Questions

1. ~~How far do we lean into the "curated discovery" layer vs. staying laser-focused on tracking as the wedge?~~ **Resolved:** the document checklist is the wedge (Section 1/2). Discovery remains a stretch pillar.
2. What's the right notification strategy for regions with lower data connectivity or SMS-dependent habits, beyond the v1 push/email baseline?
3. Should Appliq support team/group applications (common for hackathons/accelerators) in v1, or defer?
4. What's the right trust model for a future "Community Sharing" feature — open, moderated, or invite-only?
5. **New:** now that positioning is Pan-African rather than Nigeria-first, which markets beyond Nigeria/Ghana/Kenya (the current persona set) get design/testing priority next?
6. ~~The "Add by Link" pillar (paste a URL, auto-extract deadline/requirements) implies some kind of parsing service — is this rules-based per known program, an LLM-based extractor, or a hybrid?~~ **Resolved 2026-08-16 by measurement:** generic heuristics + user confirmation ship; per-programme rules measured worthless; anchored-LLM implemented but off by default pending measurement. The spike corpus revealed the real constraint was fetching (JS-rendered pages), not parsing — JS rendering is the recorded follow-up. Full decision and numbers: `docs/spike/results.md`; original option analysis: `docs/decisions/pillar-6-add-by-link-spike.md`.

7. **New (2026-08-18):** competitor research surfaced three features worth having; PM picked one (recommender tracking, now shipped). The other two are **deferred, not rejected** — don't build either without a scoping conversation, because both change the data model:
   - **Reusable document library** (Going Merry's best idea, echoed by ScholarshipOwl): one personal statement / CV / transcript owned by the *user*, reused across opportunities, so marking it Ready once marks it ready everywhere. Today `RequiredMaterial` belongs to a single `Opportunity`, so this means a new user-level model plus a join — a genuine re-architecture of the wedge. The dashboard's "shared across N" rows already hint at the value.
   - **Per-opportunity notes / essay workspace** (Teal): notes, essay prompt, and a draft link on the opportunity detail page. Cheap and high daily-use, but it competes with the checklist for the page's attention, which §4 says to check first.

Do not resolve these unilaterally in code — flag them back to PM/design if a build decision depends on one.

---

## 10. Success Metrics (what "working" means)

- **Activation:** % of signups who save their first opportunity within 48 hours
- **Retention:** % of users with ≥1 tracked opportunity still active at 30/60/90 days
- **Core value delivery:** % of tracked opportunities where the user takes an in-app status update before the deadline, vs. missed with no update
- **Deadline save rate:** self-reported applications submitted on time that would have been missed without Appliq
- **Waitlist → activated user conversion rate**

Keep these in mind when making implementation tradeoffs — e.g., a feature that improves activation but hurts retention needs a conversation, not a silent ship.
