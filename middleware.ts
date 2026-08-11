import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Route protection runs off the edge-safe config only (no Prisma — see
// auth.config.ts). The `authorized` callback there decides what's public.
export const { auth: middleware } = NextAuth(authConfig);

export default middleware;

export const config = {
  // Everything except Next internals, the auth endpoints themselves, and
  // static files. Matching /api/auth would deadlock sign-in; matching
  // /api/cron would break the reminder dispatcher, which authenticates with
  // CRON_SECRET rather than a user session (Pillar 3).
  matcher: ["/((?!api/auth|api/cron|_next/static|_next/image|favicon.ico|.*\\.).*)"],
};
