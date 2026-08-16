import Link from "next/link";

// List ⇆ Pipeline toggle shared by the two top-level views. `active` is passed
// by each page, so no client-side usePathname is needed. Hidden below sm:,
// where the bottom tab bar (BottomNav) is the primary navigation instead.
export function ViewNav({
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
    <nav className="hidden sm:inline-flex" aria-label="Primary">
      <div className="inline-flex rounded-full border border-ink/10 p-0.5">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={active === item.key ? "page" : undefined}
          className={`rounded-full px-3.5 py-1.5 font-mono text-xs uppercase tracking-wide transition-colors ${
            active === item.key
              ? "bg-ink text-paper"
              : "text-muted-ink hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
      </div>
    </nav>
  );
}
