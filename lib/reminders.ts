// Pillar 3 — Smart Deadline Reminders (scheduling logic).
//
// Fixed cadence from CLAUDE.md §2 Pillar 3: **7 days out, 3 days out,
// morning-of**. The spacing is a deliberate anti-"11pm-the-night-before"
// product decision, not a default — do not add/remove windows without updating
// the pillar spec.
//
// This module is pure and `now`-injectable so the scheduling math is
// deterministically testable (its one import, lib/urgency, is likewise pure).
// Persistence lives in lib/reminder-service.ts and sending in the
// /api/cron/reminders route — never here.
//
// Timezone note (mirrors lib/urgency.ts): times are computed in UTC for
// determinism. Per-user timezones are the known follow-up for this pillar; when
// added, this is the one place the hour/day math should change.

import { daysUntil } from "@/lib/urgency";

// Days-before-deadline for each window. 0 = the morning of the deadline day.
export type ReminderOffset = 7 | 3 | 0;

// The three windows, in chronological (send) order.
export const REMINDER_OFFSETS: readonly ReminderOffset[] = [7, 3, 0] as const;

// Hour (UTC) at which reminders fire. Morning, so "morning-of" lands early in
// the day and the 7d/3d nudges never arrive in the middle of the night.
export const REMINDER_HOUR_UTC = 8;

export type PlannedReminder = {
  offsetDays: ReminderOffset;
  scheduledFor: Date;
};

/**
 * When a reminder for `offsetDays` before `deadline` should fire:
 * REMINDER_HOUR_UTC on the calendar day that many days before the deadline.
 * Uses UTC date arithmetic (day rollovers handled by Date.UTC normalization).
 */
export function reminderTime(deadline: Date, offsetDays: ReminderOffset): Date {
  return new Date(
    Date.UTC(
      deadline.getUTCFullYear(),
      deadline.getUTCMonth(),
      deadline.getUTCDate() - offsetDays,
      REMINDER_HOUR_UTC,
    ),
  );
}

/**
 * Plans the reminders to schedule for a deadline: one per fixed window, minus
 * any whose fire time is already at/behind `now` — we never schedule a reminder
 * in the past (that also prevents re-creating a window that already fired).
 * Returns [] when there is no valid deadline.
 */
export function planReminders(
  deadline: Date | string | null | undefined,
  now: Date = new Date(),
): PlannedReminder[] {
  if (!deadline) return [];
  const date = deadline instanceof Date ? deadline : new Date(deadline);
  if (Number.isNaN(date.getTime())) return [];

  const planned: PlannedReminder[] = [];
  for (const offsetDays of REMINDER_OFFSETS) {
    const scheduledFor = reminderTime(date, offsetDays);
    if (scheduledFor.getTime() > now.getTime()) {
      planned.push({ offsetDays, scheduledFor });
    }
  }
  return planned;
}

/**
 * True when a still-SCHEDULED reminder is no longer worth sending because its
 * deadline has already passed — the dispatcher cancels these instead.
 *
 * Why this is needed at dispatch time even though planReminders() never
 * schedules into the past: rows are written when the deadline is set, but the
 * dispatcher may not run for days (an outage, a paused cron, a backlog). Every
 * window that came due meanwhile is still SCHEDULED and would otherwise send a
 * "reminder" for a deadline long gone — the opposite of the trust this pillar
 * is meant to build.
 *
 * Deliberately **calendar-day** granular, not an instant comparison: the
 * morning-of reminder fires at 08:00 UTC on the deadline day, which is after a
 * deadline stored at midnight (what you get when a user picks a date with no
 * time). `deadline < now` would cancel exactly the reminder that matters most.
 */
export function isReminderStale(
  deadline: Date,
  now: Date = new Date(),
): boolean {
  return daysUntil(deadline, now) < 0;
}

/**
 * Human label for a window, used in reminder copy and logs. Kept here so the
 * wording stays tied to the offsets it describes.
 */
export function reminderLabel(offsetDays: ReminderOffset): string {
  switch (offsetDays) {
    case 7:
      return "7 days out";
    case 3:
      return "3 days out";
    case 0:
      return "due today";
  }
}
