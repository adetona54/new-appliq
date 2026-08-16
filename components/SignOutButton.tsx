import { signOutAction } from "@/app/(auth)/actions";

// A form rather than an onClick handler so signing out works without JS and
// stays a POST — a GET sign-out can be triggered by a prefetch or an <img>.
export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center font-mono text-xs uppercase tracking-wide text-muted-ink transition-colors hover:text-ink active:text-ink sm:min-h-0 sm:py-1"
      >
        Sign out
      </button>
    </form>
  );
}
