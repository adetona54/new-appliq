# Appliq — Product Brief
**Prepared by:** Product Management, Appliq @ Google
**Status:** Post-acquisition kickoff
**Distribution:** Design, Engineering, Data/Analytics, Growth

---

## 1. Executive Summary

Appliq is a web application that helps students — primarily undergraduates and graduate students — track and manage applications for opportunities: hackathons, grants, research competitions, internships, scholarships, and fellowships. The core insight behind the product is simple but powerful: **students don't miss opportunities because they don't know about them — they miss them because they forget to apply before the deadline, or lose track of where they are in the process.**

Now that Appliq is part of Google, our mandate is to take a strong early-stage concept (validated landing page, clear positioning, initial waitlist interest) and turn it into a durable, scalable product that can serve students globally — while staying true to the energy and specificity that made it resonate in its original market (Nigerian students, with UNILAG and similar institutions as an early proof point).

---

## 2. Background & Research Findings

### What Appliq does today
- A save-and-track system for opportunities (hackathons, grants, research competitions, internships, scholarships)
- Deadline reminders and alerts
- Application progress tracking (e.g., "not started," "in progress," "submitted," "awaiting response")
- A public-facing landing page with waitlist signup, built with a bold, energetic, Gen Z-coded visual identity (dark indigo backgrounds, electric violet, neon lime accents, Space Grotesk typography)

### Why it exists
Student research and firsthand founder insight surfaced a consistent pattern: opportunity discovery is not the bottleneck — organization and follow-through are. Students juggle opportunities across email, screenshots, sticky notes, and WhatsApp groups. Deadlines are missed not from lack of ambition but from lack of a system built for how students actually track this in reality — messy, mobile-first, and social.

### Where it started
Appliq's earliest and most engaged users came from a Nigerian university context, where access to opportunities (grants, hackathons, fellowships) can be genuinely life-changing, and where the "system" for tracking them was informal at best. This is a strong signal: the product's core value proposition is not just "productivity for students," but **"don't let a life-changing deadline slip through the cracks."**

### Competitive/adjacent landscape
- General task managers (Notion, Todoist) are used today as workarounds but aren't built for the opportunity-specific workflow (funding amount, eligibility, essay requirements, recommendation letters, application stage).
- University career centers offer opportunity listings but rarely tracking tools.
- Scholarship/opportunity discovery platforms (e.g., aggregator sites) solve discovery, not follow-through — and this is where Appliq is differentiated.

---

## 3. Target Audience

### Primary persona: "The Ambitious Undergrad"
- 18–24 years old, undergraduate or early graduate student
- Actively pursuing opportunities beyond coursework: internships, hackathons, research programs, grants
- Applying to multiple things simultaneously, often across very different formats and deadlines
- Mobile-first, time-poor, deeply online (WhatsApp, Instagram, X/Twitter, Discord communities)
- Motivated by upward mobility — an opportunity landed can be genuinely transformative

### Secondary persona: "The Grad Track Researcher"
- Graduate student tracking research competitions, fellowships, conference submissions, and grant applications
- Slightly more process-heavy needs (co-author tracking, submission versions, funding cycles)

### Tertiary / expansion persona: "The Campus Community Organizer"
- Runs or is active in a student org, innovation hub, or ambassador program
- Wants to share curated opportunity lists with a peer group, not just track their own

---

## 4. Product Feel & Design Principles

The product should feel like **a trusted, sharp friend who has their life together** — not an enterprise tool, not a spreadsheet, not a school administration system.

1. **Energetic, not corporate.** Bold color, confident type, motion that feels alive — but never gimmicky at the cost of usability.
2. **Momentum over guilt.** Reminders and progress tracking should motivate, not shame. No red "OVERDUE" screamers as the default emotional register — frame around progress and possibility.
3. **Built for glance-and-go.** Most check-ins will happen in short mobile bursts between classes. Information hierarchy must work at a glance.
4. **Specific, not generic.** The product should speak the language of real opportunity types (hackathon tracks, grant tiers, research abstracts) rather than generic "task" language.
5. **Global-ready, locally credible.** Preserve the specificity that made it resonate in its original market while designing information architecture that generalizes to other countries and institutions.

---

## 5. Core Product Pillars (v1 scope for the Google-backed rebuild)

1. **Opportunity Tracker** — Save, categorize, and track opportunities through custom stages (Saved → In Progress → Submitted → Result).
2. **Smart Deadline Reminders** — Multi-channel nudges (push, email, and eventually SMS/WhatsApp for lower-connectivity regions) timed around each opportunity's real deadline structure.
3. **Opportunity Profile Fields** — Structured metadata per opportunity: eligibility, funding/prize value, required materials (essay, transcript, recommendation letters), and application URL.
4. **Progress Dashboard** — At-a-glance view of everything in flight, sortable by urgency, type, and stage.
5. **(Stretch) Discovery Layer** — Curated/aggregated opportunity feed, personalized by field of study, region, and student level — to be scoped after core tracking is validated.
6. **(Stretch) Community Sharing** — Allow organizers/communities to publish curated opportunity lists to their members.

---

## 6. Team & Role Assignments

| Role | Owner Responsibility |
|---|---|
| **Product Manager (Lead)** | Overall roadmap, prioritization, cross-functional alignment, success metrics ownership |
| **UX Researcher** | Validate persona assumptions, run usability studies with target students (including original Nigerian student base), map the full opportunity-tracking journey end-to-end |
| **Product Designer (Lead)** | Own visual identity evolution, design system, ensure "energetic not corporate" principle is upheld at scale |
| **Interaction/Motion Designer** | Own the animation/motion language (dashboard live-population, transitions, reminder states) |
| **Frontend Engineering Lead** | Own web app architecture, component system, performance and accessibility (including prefers-reduced-motion, mobile-first responsiveness) |
| **Backend Engineering Lead** | Own data model for opportunities/users/reminders, notification infrastructure, auth |
| **Data/Analytics Lead** | Define and instrument success metrics, funnel tracking from waitlist → activation → retention |
| **Growth/Lifecycle Marketing** | Own reminder/notification tone and cadence strategy, re-engagement flows, waitlist-to-launch conversion |
| **Trust & Safety / Privacy** | Ensure student data (especially minors in some markets, academic records) is handled to Google's privacy bar |
| **Localization Lead** | Scope what's needed to generalize beyond the original market without losing cultural specificity |

---

## 7. Success Metrics (initial framework)

- **Activation:** % of signups who save their first opportunity within 48 hours
- **Retention:** % of users with ≥1 tracked opportunity still active at 30/60/90 days
- **Core value delivery:** % of tracked opportunities where the user takes an in-app action (status update) before the deadline, vs. missed with no update
- **Deadline save rate:** Estimated number of applications submitted on time that the user self-reports would have been missed without Appliq
- **Waitlist → activated user conversion rate**

---

## 8. Open Questions for the Team

1. How far do we lean into the "curated discovery" layer vs. staying laser-focused on tracking as the wedge?
2. What's the right notification strategy for regions with lower data connectivity or SMS-dependent habits?
3. Should Appliq support team/group applications (common for hackathons) in v1, or defer?
4. What's the right trust model for a "Community Sharing" feature — open, moderated, or invite-only?
5. How do we preserve founder-market fit (the original Nigerian student community) as a design and testing anchor while building for global scale?

---

## 9. Next Steps

1. Design team to run 5–8 user interviews against the personas above (target: original user base + 2 new markets)
2. Frontend to propose updated component architecture building on the existing landing page design system
3. Backend to draft initial data model for opportunities, users, and reminders
4. PM to finalize v1 scope cut (Core Product Pillars 1–4) and timeline for design/dev handoff
