"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { signIn, signOut } from "@/auth";

// Auth server actions. Both return a { error } string for the form to render
// rather than throwing, so a failed attempt re-renders the page with a message
// instead of hitting the error boundary.

export type AuthFormState = { error?: string };

// Deliberately vague: the same message for "no such account" and "wrong
// password" so this can't be used to discover which addresses are registered.
const BAD_CREDENTIALS = "That email and password don't match.";

const MIN_PASSWORD_LENGTH = 8;

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
    name: String(formData.get("name") ?? "").trim(),
  };
}

export async function signInWithPassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) return { error: "Enter your email and password." };

  try {
    // redirectTo is handled by next-auth via a thrown NEXT_REDIRECT, which is
    // why the catch below has to re-throw anything that isn't an AuthError.
    await signIn("credentials", { email, password, redirectTo: "/" });
    return {};
  } catch (err) {
    if (err instanceof AuthError) return { error: BAD_CREDENTIALS };
    throw err;
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/sign-in" });
}

export async function signUpWithPassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password, name } = readCredentials(formData);

  if (!email || !password) return { error: "Enter your email and password." };
  if (!email.includes("@")) return { error: "That doesn't look like an email address." };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Safe to be specific here: whoever is signing up already learns the
    // address is taken by the failure itself.
    return { error: "An account with that email already exists. Sign in instead." };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: { email, passwordHash, name: name || null },
  });

  try {
    // Straight into the onboarding flow — a new account has nothing to show on
    // the home list, and activation (CLAUDE.md §10) is measured from here.
    await signIn("credentials", { email, password, redirectTo: "/welcome" });
    return {};
  } catch (err) {
    if (err instanceof AuthError) return { error: BAD_CREDENTIALS };
    throw err;
  }
}
