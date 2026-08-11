import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Vitest needs the `@/*` alias spelled out — it does not read tsconfig paths.
// Without this, any lib/ module that imports a sibling via `@/lib/...` fails to
// load under test, which silently limits what is testable to modules with no
// internal imports. Mirrors the `paths` entry in tsconfig.json; keep in sync.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    // Pure lib/ logic only — no DOM/React setup (CLAUDE.md §6a). Add an
    // environment here when component tests first need one.
    include: ["lib/**/*.test.ts"],
  },
});
