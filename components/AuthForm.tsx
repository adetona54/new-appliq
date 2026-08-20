"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { AuthFormState } from "@/app/(auth)/actions";

// Shared email/password form for sign-in and sign-up. The only differences
// between the two modes are the name field, the password hint, and the button
// copy — not enough to justify two components.

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 w-full rounded-md bg-lime px-5 py-3 font-label text-xs uppercase tracking-wide text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "One moment…" : label}
    </button>
  );
}

export function AuthForm({
  mode,
  action,
  googleEnabled,
}: {
  mode: "sign-in" | "sign-up";
  action: (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  googleEnabled: boolean;
}) {
  const [state, formAction] = useActionState<AuthFormState, FormData>(action, {});
  const isSignUp = mode === "sign-up";

  return (
    <div className="mt-8">
      {googleEnabled && (
        <>
          {/* Full-page navigation on purpose: this is the NextAuth handler,
              not a page — client-side routing would break the OAuth redirect. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/auth/signin/google"
            className="flex w-full items-center justify-center rounded-md border border-ink/15 bg-white/60 px-5 py-3 font-label text-xs uppercase tracking-wide transition-colors hover:border-ink/35"
          >
            Continue with Google
          </a>
          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-ink/10" />
            <span className="font-label text-[10px] uppercase tracking-widest text-muted-ink">
              or
            </span>
            <span className="h-px flex-1 bg-ink/10" />
          </div>
        </>
      )}

      <form action={formAction} className="space-y-4">
        {isSignUp && (
          <label className="block">
            <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
              Name <span className="normal-case tracking-normal">(optional)</span>
            </span>
            <input
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Amina Okafor"
              className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
            />
          </label>
        )}

        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Email
          </span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="amina@unilag.edu.ng"
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          />
        </label>

        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Password
          </span>
          <input
            name="password"
            type="password"
            required
            minLength={isSignUp ? 8 : undefined}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          />
          {isSignUp && (
            <span className="mt-1.5 block font-label text-[10px] text-muted-ink">
              At least 8 characters.
            </span>
          )}
        </label>

        {state.error && (
          <p
            role="alert"
            className="rounded-md border border-coral/40 bg-coral/10 px-3 py-2.5 text-sm text-ink"
          >
            {state.error}
          </p>
        )}

        <Submit label={isSignUp ? "Create account" : "Sign in"} />
      </form>
    </div>
  );
}
