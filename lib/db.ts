import { PrismaClient } from "@prisma/client";

// Prisma client singleton. Next.js dev mode hot-reloads modules, which would
// otherwise create a new PrismaClient (and a new connection pool) on every
// reload and exhaust Postgres connections. Cache it on globalThis in dev.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
