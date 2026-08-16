import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// Brand typography (CLAUDE.md §4). next/font self-hosts these — no runtime
// request to Google Fonts, which matters on the inconsistent connections our
// students are on. Each exposes a CSS var consumed by tailwind.config.ts.
// Direction (dashboard-redesign pass, PM-approved): warmer and more confident
// than the original Geist/Instrument Serif/JetBrains Mono trio — Fraunces
// carries the editorial voice (and the italic-emphasis device), Manrope the
// UI, IBM Plex Mono the data labels.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans-ui",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono-label",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Appliq — every document, every deadline",
  description:
    "Track what each opportunity actually requires — which document is done, which is missing — and follow through before the deadline.",
};

// viewportFit=cover lets the mobile bottom tab bar pad against the home
// indicator with env(safe-area-inset-bottom). The literal hex repeats the
// paper token from tailwind.config.ts because this is TS, not CSS — update
// both if the token ever changes.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F4EFE6",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${manrope.variable} ${plexMono.variable}`}
    >
      <body className="min-h-screen bg-paper text-ink">{children}</body>
    </html>
  );
}
