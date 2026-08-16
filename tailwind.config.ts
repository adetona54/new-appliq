import type { Config } from "tailwindcss";

// Brand tokens sourced from CLAUDE.md Section 4 — Brand & Design System.
// Canonical source: docs/Appliq Landing.html. Do not introduce ad-hoc hex
// values in components; extend this file instead so the design system stays
// in one place.
//
// Superseded: an earlier deep-indigo/electric-violet/Space-Grotesk palette
// was used before the canonical landing page design was finalized. Retired —
// do not reintroduce those tokens.

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F4EFE6",   // primary light background
        ink: "#16140F",     // primary dark background / text on paper
        lime: "#C7F23C",    // the one loud accent — CTAs, progress, "ready" states. Sparing use only.
        coral: "#FF6A4D",   // urgency/"hot" states
        lilac: "#C9B8FF",   // "saved" pipeline stage, tertiary accents
        sky: "#9BD4FF",     // tertiary accent, used sparingly
        butter: "#FFD86B",  // "applied" pipeline stage, warm-urgency states
        "muted-ink": "#6B655A", // secondary text/captions on paper background
      },
      fontFamily: {
        // Fonts are loaded via next/font in app/layout.tsx, which sets these CSS
        // variables. next/font self-hosts them — important for the inconsistent-
        // connection constraint (CLAUDE.md §1). Fraunces/Manrope/IBM Plex Mono
        // replaced the original trio in the dashboard-redesign pass (PM call:
        // warmer, more confident, more character in the numerals).
        sans: ["var(--font-sans-ui)", "sans-serif"],
        serif: ["var(--font-display)", "serif"], // display headlines, italic emphasis words
        mono: ["var(--font-mono-label)", "monospace"], // labels, tags, timestamps, section eyebrows
      },
    },
  },
  plugins: [],
};

export default config;
