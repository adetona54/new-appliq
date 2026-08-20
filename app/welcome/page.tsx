import Link from "next/link";
import { getCurrentUser } from "@/lib/current-user";
import { displayName } from "@/lib/format";
import { skipOnboarding } from "@/app/welcome/actions";
import { OnboardingShell } from "@/components/OnboardingShell";

export const dynamic = "force-dynamic";

// Step 1 of 3. Sets expectations in one screen and gets out of the way — the
// value is in step 3 (the checklist), so nothing here should slow the user down.
export default async function WelcomePage() {
  const user = await getCurrentUser();

  return (
    <OnboardingShell step={1} eyebrow="Welcome">
      <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">
        Hello, {displayName(user)}. Let&rsquo;s set up your{" "}
        <em>first checklist</em>.
      </h1>
      <p className="mt-4 text-muted-ink">
        Most applications aren&rsquo;t lost to a lack of ambition — they&rsquo;re
        lost to a transcript nobody requested in time. Appliq tracks every
        document for every opportunity, and nudges you at 7 days, 3 days, and
        the morning of.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link
          href="/welcome/opportunity"
          className="rounded-md bg-lime px-5 py-3 font-label text-xs uppercase tracking-wide text-ink transition-opacity hover:opacity-90"
        >
          Add my first opportunity
        </Link>
        <form action={skipOnboarding}>
          <button
            type="submit"
            className="font-label text-xs uppercase tracking-wide text-muted-ink transition-colors hover:text-ink"
          >
            Skip for now
          </button>
        </form>
      </div>
    </OnboardingShell>
  );
}
