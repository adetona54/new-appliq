import Link from "next/link";

// Narrow, centered shell for the signed-out surfaces. Deliberately quieter than
// the app itself — one column, no nav — so the only thing to do is sign in.
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-12">
      <Link
        href="/sign-in"
        className="font-label text-xs uppercase tracking-widest text-muted-ink"
      >
        Appliq
      </Link>
      {children}
    </main>
  );
}
