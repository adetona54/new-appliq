import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { signInWithPassword } from "@/app/(auth)/actions";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <>
      <h1 className="mt-6 font-display text-4xl leading-tight">
        Welcome <em>back</em>.
      </h1>
      <p className="mt-3 text-sm text-muted-ink">
        Every document, every deadline — right where you left them.
      </p>

      <AuthForm
        mode="sign-in"
        action={signInWithPassword}
        googleEnabled={googleEnabled}
      />

      <p className="mt-8 font-label text-xs text-muted-ink">
        No account yet?{" "}
        <Link href="/sign-up" className="text-ink underline underline-offset-4">
          Start tracking
        </Link>
      </p>
    </>
  );
}
