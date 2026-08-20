import Link from "next/link";

// Mobile primary navigation (below sm:) — sticky bottom tab bar. The desktop
// side rail (SideNav) takes over at sm: and up; on a phone, three nav tabs plus
// sign-out and New in a page header overflows 360px, so the primary nav moves
// to the thumb zone instead (CLAUDE.md §3: design for short mobile bursts).
// Editorial-quiet on purpose — paper, hairline border, mono labels; the one
// loud element is the lime dot marking the active tab. Filled blocks are the
// capsule's job, not the bottom bar's.
export function BottomNav({
  active,
}: {
  active: "dashboard" | "list" | "pipeline";
}) {
  const items = [
    { key: "dashboard", href: "/dashboard", label: "Home" },
    { key: "list", href: "/", label: "List" },
    { key: "pipeline", href: "/pipeline", label: "Pipeline" },
  ] as const;

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <div className="mx-auto flex max-w-3xl">
        {items.map((item) => {
          const isActive = active === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 py-2 font-label text-[11px] uppercase tracking-wide transition-colors active:opacity-70 ${
                isActive ? "text-ink" : "text-muted-ink"
              }`}
            >
              {item.label}
              {/* Always rendered — an empty dot slot keeps the three tabs'
                  labels on one baseline whether or not a dot is shown. */}
              <span
                aria-hidden
                className={`h-1.5 w-1.5 rounded-full ${
                  isActive ? "bg-lime" : "bg-transparent"
                }`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
