import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

// Edge-safe half of the Auth.js config (CLAUDE.md §5).
//
// Why this file is split from auth.ts: middleware runs on the Edge runtime,
// where Prisma cannot run. So everything the middleware needs — pages, the
// `authorized` check, JWT/session shape — lives here with no database import,
// and auth.ts adds the Prisma adapter + Credentials provider for the Node
// runtime. Importing lib/db from this file will break the middleware.

// Routes reachable while signed out. Everything else requires a session.
const PUBLIC_ROUTES = ["/sign-in", "/sign-up"];

// Google is registered only when credentials are present. Auth.js throws at
// init on a provider with a missing client id/secret, and per .env.example
// OAuth vars are optional — an unconfigured Google shouldn't take down
// email/password sign-in in dev.
const googleProvider =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [
        Google({
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          allowDangerousEmailAccountLinking: true,
        }),
      ]
    : [];

export const authConfig = {
  providers: googleProvider,
  pages: {
    signIn: "/sign-in",
  },
  session: {
    // Required by the Credentials provider — it cannot use database sessions.
    strategy: "jwt",
  },
  callbacks: {
    // Runs in middleware. Returning false redirects to `pages.signIn`.
    authorized({ auth, request }) {
      const signedIn = Boolean(auth?.user?.id);
      const { pathname } = request.nextUrl;

      if (PUBLIC_ROUTES.some((r) => pathname.startsWith(r))) {
        // Bounce an already-signed-in user off the auth pages.
        if (signedIn) {
          return Response.redirect(new URL("/", request.nextUrl));
        }
        return true;
      }
      return signedIn;
    },
    jwt({ token, user }) {
      // `user` is only present on initial sign-in; persist the DB id so the
      // session callback can expose it without a query on every request.
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub && session.user) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
