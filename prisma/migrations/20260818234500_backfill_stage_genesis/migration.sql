-- Backfill: give every opportunity that predates stage history its genesis event.
--
-- Without this, an existing account has an empty stage_events table, and the
-- activity summary cannot tell "no history was ever recorded" apart from "you
-- did nothing this week" — it would report zero activity forever.
--
-- What is recorded is deliberately the *true* fact and not a guess: every
-- opportunity starts at SAVED (the column default), so the genesis row is
-- `from NULL -> SAVED` stamped at the opportunity's own createdAt. Any later
-- move is genuinely unknowable — it happened before anything was recording —
-- and is therefore NOT invented here. That keeps the backfill conservative:
-- it can under-report historical activity, never over-report it.
--
-- Guarded by NOT EXISTS so it is safe if replayed against a database that has
-- already started recording events.

INSERT INTO "stage_events" ("id", "opportunityId", "from", "to", "createdAt")
SELECT
  -- Deterministic, collision-free id in the shape the app's cuid()s take, so a
  -- replay produces the same rows rather than duplicates.
  'genesis' || substr(md5(o."id"), 1, 18),
  o."id",
  NULL,
  'SAVED'::"Stage",
  o."createdAt"
FROM "opportunities" o
WHERE NOT EXISTS (
  SELECT 1 FROM "stage_events" e WHERE e."opportunityId" = o."id"
);
