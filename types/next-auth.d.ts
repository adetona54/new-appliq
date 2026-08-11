import type { DefaultSession } from "next-auth";

// Auth.js's default session user is {name, email, image} — no id. We put the
// database id on the token in auth.config.ts's jwt callback and surface it in
// the session callback, so widen the type to match what those callbacks
// guarantee. lib/current-user.ts is the only consumer.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}
