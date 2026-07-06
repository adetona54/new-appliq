import { prisma } from "@/lib/db";
import type { User } from "@prisma/client";

// ---------------------------------------------------------------------------
// TEMPORARY dev-user stub — replace with a real NextAuth (Auth.js v5) session.
//
// This is the SINGLE choke-point for "who is the current user". Every server
// action and page resolves identity through getCurrentUser(). When auth lands
// (its own PR — CLAUDE.md §5), swap the body of this function to read the
// NextAuth session and delete DEMO_USER_EMAIL; nothing else should need to
// change. Do NOT scatter user lookups elsewhere.
// ---------------------------------------------------------------------------

export const DEMO_USER_EMAIL = "demo@appliq.app";

export async function getCurrentUser(): Promise<User> {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
  });

  if (!user) {
    throw new Error(
      `Demo user (${DEMO_USER_EMAIL}) not found. Run \`npm run db:seed\` to create it. ` +
        `This stub stands in for NextAuth until auth is implemented.`,
    );
  }

  return user;
}
