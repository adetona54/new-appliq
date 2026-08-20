import Link from "next/link";
import { House, ListChecks, Kanban, Plus, SignOut } from "@phosphor-icons/react/ssr";
// The `Icon` component type lives in /lib, not the /ssr barrel (which exports
// only the glyphs themselves).
import type { Icon } from "@phosphor-icons/react/lib";
import { signOutAction } from "@/app/(auth)/actions";
import { NotificationBell } from "@/components/dash/NotificationBell";
import type { FeedItem } from "@/lib/notification-service";

// Desktop primary navigation (sm: and up) — a fixed left rail that replaces the
// per-page header capsule. Three views that used to compete with the page title
// for header width now have a permanent home, which buys the content column
// back its full measure and gives "New application" a standing CTA instead of a
// small button wedged beside the greeting.
//
// Icons are Phosphor at `bold` weight — the stroke matches the 1.5px ink
// borders the rest of the poster language uses, so they read as part of the
// system rather than decoration. They are imported from the /ssr entrypoint,
// which ships plain SVG with no client component boundary; the rail stays a
// server component and costs zero JS.
//
// Below sm: this renders nothing — BottomNav owns the thumb zone (CLAUDE.md
// §6a mobile design pass). House convention: the `sm:` breakpoint only.

export type NavKey = "dashboard" | "list" | "pipeline";

const ITEMS: { key: NavKey; href: string; label: string; icon: Icon }[] = [
  { key: "dashboard", href: "/dashboard", label: "Home", icon: House },
  // ListChecks over a generic list glyph on purpose: the home list leads on
  // document readiness, and the checklist is the wedge (CLAUDE.md §1).
  { key: "list", href: "/", label: "Applications", icon: ListChecks },
  { key: "pipeline", href: "/pipeline", label: "Pipeline", icon: Kanban },
];

export function SideNav({
  active,
  userName,
  notifications,
}: {
  active: NavKey;
  userName: string;
  notifications: FeedItem[];
}) {
  return (
    // Plain <aside>, deliberately unlabelled: an aside is `complementary`, not
    // `navigation`, so putting aria-label="Primary" here would name the wrong
    // landmark and leave the actual nav anonymous. The <nav> below carries it.
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r-[1.5px] border-ink bg-paper px-5 py-7 sm:flex">
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          {/* The wordmark's one loud element, sized to the cap height. */}
          <span
            aria-hidden
            className="size-5 shrink-0 rounded-[6px] border-[1.5px] border-ink bg-lime"
          />
          <span className="font-display text-2xl leading-none tracking-tight">
            Appliq
          </span>
        </Link>
        <NotificationBell items={notifications} align="left" size="sm" />
      </div>

      <p className="mt-8 font-label text-[10px] uppercase tracking-[0.14em] text-muted-ink">
        Navigate
      </p>

      <nav aria-label="Primary" className="mt-2.5 flex flex-col gap-1">
        {ITEMS.map(({ key, href, label, icon: Glyph }) => {
          const isActive = active === key;
          return (
            <Link
              key={key}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg border-[1.5px] px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "border-ink bg-ink text-paper"
                  : "border-transparent text-muted-ink hover:border-ink/15 hover:bg-ink/5 hover:text-ink"
              }`}
            >
              <Glyph size={19} weight="bold" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <Link
        href="/opportunities/new"
        className="mt-6 flex min-h-11 items-center justify-center gap-2 rounded-lg border-[1.5px] border-ink bg-lime px-3 py-2.5 font-label text-xs uppercase tracking-wide text-ink transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] active:translate-x-0 active:translate-y-0 active:shadow-none"
      >
        <Plus size={15} weight="bold" aria-hidden />
        New application
      </Link>

      {/* Pushes the account block to the foot of the rail. */}
      <div className="flex-1" />

      <div className="border-t-[1.5px] border-ink/15 pt-4">
        <p className="truncate font-label text-[10px] uppercase tracking-[0.12em] text-muted-ink">
          Signed in as
        </p>
        <p className="mt-1 truncate text-sm font-medium">{userName}</p>
        {/* A form rather than an onClick handler so signing out works without
            JS and stays a POST — a GET sign-out can be triggered by a prefetch
            or an <img>. */}
        <form action={signOutAction}>
          <button
            type="submit"
            className="mt-2 inline-flex min-h-9 items-center gap-1.5 font-label text-[11px] uppercase tracking-wide text-muted-ink transition-colors hover:text-coral"
          >
            <SignOut size={14} weight="bold" aria-hidden />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
