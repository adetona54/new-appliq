import Link from "next/link";
import { Plus, SignOut } from "@phosphor-icons/react/ssr";
import { displayName } from "@/lib/format";
import { signOutAction } from "@/app/(auth)/actions";
import { SideNav, type NavKey } from "@/components/SideNav";
import { BottomNav } from "@/components/BottomNav";
import { NotificationBell } from "@/components/dash/NotificationBell";
import { syncNotifications, getNotifications } from "@/lib/notification-service";

// The chrome every signed-in view sits inside: a fixed left rail at sm:+, a
// compact sticky bar below sm:, and the bottom tab bar in the thumb zone.
//
// Why a wrapper component rather than a route-group layout: pages pass `active`
// explicitly (the house convention ViewNav established — no client-side
// usePathname), and moving `app/opportunities/` into a `(app)/` group would
// rewrite the `@/app/opportunities/actions` import in five components for no
// behavioural gain. The shell also needs the page's already-loaded `user`, which
// a layout cannot receive.
//
// Notifications sync here rather than on the dashboard alone: the bell is now
// reachable from every screen, so every screen should heal the feed. Same
// contract as before (lib/notification-service) — at most one visit stale.

const WIDTHS = {
  "3xl": "max-w-3xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
} as const;

export async function AppShell({
  active,
  user,
  width = "3xl",
  children,
}: {
  active: NavKey;
  user: { id: string; name: string | null; email: string };
  width?: keyof typeof WIDTHS;
  children: React.ReactNode;
}) {
  await syncNotifications(user.id);
  const feed = await getNotifications(user.id);

  return (
    <>
      <SideNav
        active={active}
        userName={displayName(user)}
        notifications={feed}
      />

      {/* Mobile bar. The three actions that used to crowd every page header
          (alerts, New, sign out) live here once, leaving the page's own header
          to be nothing but the headline — which is what the editorial layout
          wants at 360px. */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-[1.5px] border-ink bg-paper px-5 py-3 sm:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-4 shrink-0 rounded-[5px] border-[1.5px] border-ink bg-lime"
          />
          <span className="font-display text-xl leading-none tracking-tight">
            Appliq
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <NotificationBell items={feed} size="sm" />
          <Link
            href="/opportunities/new"
            aria-label="New application"
            className="grid size-9 place-items-center rounded-full border-[1.5px] border-ink bg-lime text-ink active:opacity-70"
          >
            <Plus size={16} weight="bold" aria-hidden />
          </Link>
          <form action={signOutAction} className="flex">
            <button
              type="submit"
              aria-label="Sign out"
              className="grid size-9 place-items-center rounded-full border-[1.5px] border-ink/25 text-muted-ink active:opacity-70"
            >
              <SignOut size={15} weight="bold" aria-hidden />
            </button>
          </form>
        </div>
      </header>

      {/* pl matches SideNav's w-60. pb clears the bottom tab bar on phones. */}
      <div className="sm:pl-60">
        <main
          className={`mx-auto ${WIDTHS[width]} px-5 pb-28 pt-8 sm:pb-16 sm:pt-14`}
        >
          {children}
        </main>
      </div>

      <BottomNav active={active} />
    </>
  );
}
