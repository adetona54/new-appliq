import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import type { User } from "@prisma/client";
import { auth } from "@/auth";

// ---------------------------------------------------------------------------
// The SINGLE choke-point for "who is the current user". Every server action and
// page resolves identity through getCurrentUser(); do NOT scatter session
// lookups elsewhere.
//
// This replaced the pre-auth dev stub. The signature is deliberately unchanged
// (still `Promise<User>`, still throws-or-redirects rather than returning null)
// so no call site needed touching when real auth landed.
// ---------------------------------------------------------------------------

/**
 * The signed-in user, or a redirect to /sign-in.
 *
 * Middleware already gates these routes, so reaching the redirect here means
 * either a session whose user row is gone (deleted account with a live cookie)
 * or a route missing from the matcher — a safety net, not the primary gate.
 */
export async function getCurrentUser(): Promise<User> {
  const user = await getOptionalUser();
  if (!user) redirect("/sign-in");
  return user;
}

/**
 * The signed-in user, guaranteed to have finished (or skipped) onboarding.
 *
 * Use on the main app views; the /welcome flow itself must use
 * getCurrentUser() or this would redirect in a loop. This check lives here
 * rather than in middleware because `onboardedAt` is a database column and
 * middleware runs on the Edge runtime, where Prisma cannot run.
 */
export async function requireOnboardedUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user.onboardedAt) redirect("/welcome");
  return user;
}

/**
 * The signed-in user, or null. For surfaces that must render either way (the
 * auth pages themselves) — everywhere else wants getCurrentUser().
 */
export async function getOptionalUser(): Promise<User | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  return prisma.user.findUnique({ where: { id: userId } });
}
