import { signOutAction } from "@/app/(auth)/actions";

// A form rather than an onClick handler so signing out works without JS and
// stays a POST — a GET sign-out can be triggered by a prefetch or an <img>.
export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="font-mono text-xs uppercase tracking-wide text-muted-ink transition-colors hover:text-ink"
      >
        Sign out
      </button>
    </form>
  );
}
