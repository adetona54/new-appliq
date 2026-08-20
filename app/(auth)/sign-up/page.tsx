import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { signUpWithPassword } from "@/app/(auth)/actions";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <>
      <h1 className="mt-6 font-display text-4xl leading-tight">
        Stop losing track of what&rsquo;s <em>due</em>.
      </h1>
      <p className="mt-3 text-sm text-muted-ink">
        One checklist per opportunity. Reminders at 7 days, 3 days, and the
        morning of — never at 11pm the night before.
      </p>

      <AuthForm
        mode="sign-up"
        action={signUpWithPassword}
        googleEnabled={googleEnabled}
      />

      <p className="mt-8 font-label text-xs text-muted-ink">
        Already tracking?{" "}
        <Link href="/sign-in" className="text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </>
  );
}
