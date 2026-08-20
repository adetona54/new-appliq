"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { NotificationKind } from "@prisma/client";
import type { FeedItem } from "@/lib/notification-service";
import { markAllRead } from "@/app/notifications/actions";

// The dashboard bell. Feed items are computed server-side from live
// deadlines (state, not events — see lib/notifications.ts), so what the
// panel says always agrees with the spotlight and the calendar. Pills follow
// the shared urgency scale strictly: coral for hot bands (overdue/today/3d),
// butter for the 7-day band — never a private colour language.

const KIND_PILL: Record<NotificationKind, string> = {
  DEADLINE_OVERDUE: "bg-coral text-paper",
  DEADLINE_TODAY: "bg-coral text-paper",
  DEADLINE_3D: "bg-coral text-paper",
  DEADLINE_7D: "bg-butter text-ink",
};

function kindCopy(kind: NotificationKind, daysLeft: number | null): string {
  if (kind === "DEADLINE_OVERDUE")
    return daysLeft !== null ? `Overdue by ${Math.abs(daysLeft)}d` : "Overdue";
  if (kind === "DEADLINE_TODAY") return "Due today";
  if (kind === "DEADLINE_3D") return `${daysLeft ?? 3} days left`;
  return `${daysLeft ?? 7} days left`;
}

export function NotificationBell({
  items,
  // Which edge the panel hangs from. "right" (the default) suits a button at
  // the right end of a page header; "left" is for the desktop side rail, where
  // a right-anchored panel would open off the left edge of the screen.
  align = "right",
  size = "md",
}: {
  items: FeedItem[];
  align?: "left" | "right";
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(
    () => new Set(items.filter((i) => i.read).map((i) => i.id)),
  );
  const [, startTransition] = useTransition();

  const unread = items.filter((i) => !readIds.has(i.id)).length;

  function handleMarkAll() {
    // Optimistic: the bell count is the signal, so it clears instantly on a
    // slow connection and reconciles when the action lands.
    setReadIds(new Set(items.map((i) => i.id)));
    startTransition(async () => {
      await markAllRead();
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`relative grid place-items-center rounded-full border-[1.5px] border-ink bg-paper font-label font-semibold text-ink transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
          size === "sm" ? "size-9 text-sm" : "size-11 text-base"
        }`}
      >
        !
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border border-ink bg-coral px-1 py-0.5 font-label text-[10px] font-medium leading-none text-paper"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Click-catcher closes the panel without stealing the row links. */}
          <button
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div
            className={`absolute z-50 mt-2 max-h-[70vh] w-[min(92vw,380px)] overflow-y-auto rounded-3xl border-[1.5px] border-ink bg-paper p-5 shadow-[8px_8px_0_0_var(--color-ink)] ${
              align === "left" ? "left-0" : "right-0"
            }`}
          >
            <div className="flex items-center justify-between font-label text-[11px] uppercase tracking-[0.08em]">
              <span className="text-ink">Notifications</span>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  className="min-h-9 px-1 text-[10px] text-muted-ink underline decoration-dotted underline-offset-4 hover:text-ink active:text-ink"
                >
                  Mark all read
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <p className="mt-4 font-display text-lg leading-snug text-ink/70">
                Nothing needs you — deadlines beyond a week out don&rsquo;t
                earn a bell.
              </p>
            ) : (
              <ul className="mt-3">
                {items.map((item) => {
                  const isUnread = !readIds.has(item.id);
                  return (
                    <li key={item.id} className="border-b border-dashed border-ink/15 last:border-0">
                      <Link
                        href={`/opportunities/${item.opportunityId}`}
                        onClick={() => setOpen(false)}
                        className="flex min-h-14 items-center gap-3 py-2.5 active:opacity-70"
                      >
                        <span
                          aria-hidden
                          className={`shrink-0 rounded-full border border-ink px-2 py-0.5 font-label text-[9px] uppercase tracking-[0.05em] ${KIND_PILL[item.kind]}`}
                        >
                          {kindCopy(item.kind, item.daysLeft)}
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">
                          <span className="block truncate text-[13px] font-medium">
                            {item.title}
                          </span>
                          {item.organization && (
                            <span className="block truncate font-label text-[10px] uppercase tracking-[0.04em] text-muted-ink">
                              {item.organization}
                            </span>
                          )}
                        </span>
                        {isUnread && (
                          <span
                            aria-hidden
                            className="size-2 shrink-0 rounded-full bg-coral"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
