import Link from "next/link";
import { getCurrentUser } from "@/lib/current-user";
import { saveProfile } from "@/app/welcome/actions";
import { OnboardingShell } from "@/components/OnboardingShell";
import { SubmitButton } from "@/components/SubmitButton";

export const dynamic = "force-dynamic";

// Step 2 of 4. `school`, `fieldOfStudy` and `country` have been columns on User
// since the first migration and were collected nowhere — this is the screen
// that fills them.
//
// EVERY FIELD IS OPTIONAL AND SKIP IS AS PROMINENT AS CONTINUE, on purpose.
// Activation is a tracked metric (CLAUDE.md §10: first opportunity saved within
// 48 hours) and this screen sits between a student and the checklist that makes
// them stay. It earns its place only because it is genuinely skippable — if it
// ever starts gating progress, it should be moved after the payoff instead.
//
// The country datalist leads with the markets the personas come from
// (CLAUDE.md §3) but stays a free-text input: suggesting the common answers is
// helpful, restricting to them would be wrong for a Pan-African product with
// students everywhere.

const COUNTRY_SUGGESTIONS = [
  "Nigeria",
  "Ghana",
  "Kenya",
  "Rwanda",
  "Senegal",
  "Ethiopia",
  "South Africa",
  "Uganda",
  "Tanzania",
  "Egypt",
  "Morocco",
  "Côte d'Ivoire",
  "Cameroon",
  "Zambia",
];

export default async function ProfilePage() {
  const user = await getCurrentUser();

  return (
    <OnboardingShell step={2} eyebrow="About you">
      <h1 className="mt-4 font-display text-4xl leading-tight">
        A little about <em>you</em>.
      </h1>
      <p className="mt-3 text-sm text-muted-ink">
        All optional, and changeable later. It helps us word reminders sensibly
        and, later, suggest opportunities you&rsquo;re actually eligible for.
      </p>

      <form action={saveProfile} className="mt-8 space-y-4">
        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            School or university
          </span>
          <input
            name="school"
            defaultValue={user.school ?? ""}
            autoFocus
            placeholder="University of Lagos"
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          />
        </label>

        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Field of study
          </span>
          <input
            name="fieldOfStudy"
            defaultValue={user.fieldOfStudy ?? ""}
            placeholder="Public Health"
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          />
        </label>

        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Country
          </span>
          <input
            name="country"
            list="country-suggestions"
            defaultValue={user.country ?? ""}
            placeholder="Nigeria"
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          />
          <datalist id="country-suggestions">
            {COUNTRY_SUGGESTIONS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <span className="mt-1.5 block font-label text-[10px] text-muted-ink">
            Used for deadline timing — nothing is shared with anyone.
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <SubmitButton className="min-h-11 rounded-md border-[1.5px] border-ink bg-lime px-5 py-3 font-label text-xs uppercase tracking-wide text-ink transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] active:translate-x-0 active:translate-y-0 active:shadow-none disabled:opacity-50">
            Continue
          </SubmitButton>
          <Link
            href="/welcome/opportunity"
            className="inline-flex min-h-11 items-center font-label text-xs uppercase tracking-wide text-muted-ink transition-colors hover:text-ink"
          >
            Skip this
          </Link>
        </div>
      </form>
    </OnboardingShell>
  );
}
