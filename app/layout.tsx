import type { Metadata, Viewport } from "next";
import { Outfit, Inter } from "next/font/google";
import "./globals.css";

// Brand typography (CLAUDE.md §4). next/font self-hosts these — no runtime
// request to Google Fonts, which matters on the inconsistent connections our
// students are on. Each exposes a CSS var consumed by the @theme block in
// app/globals.css, which is where the brand tokens live.
//
// Direction (sidebar/typography pass, PM call — third and hopefully final font
// iteration): the Fraunces/Manrope/IBM Plex Mono trio is retired along with the
// serif-display idea itself. Researched against the references PM named —
// ecdatabase.org runs Outfit + Inter, schoolhouse.world runs Inter throughout —
// and neither uses a serif display face or mono for UI. So: Outfit carries
// headlines and key numerals, Inter carries everything else including the
// small-caps labels that used to be mono. The warm palette and the loud accents
// stay; only the type changed.
// The CSS variables are named for the FACE, not the role — `--font-outfit`,
// not `--font-display`. The role names (`--font-display`, `--font-sans`,
// `--font-label`) are owned by the @theme block in globals.css, and a face
// declaring the same custom property would collide with the token that points
// at it.
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Appliq — every document, every deadline",
  description:
    "Track what each opportunity actually requires — which document is done, which is missing — and follow through before the deadline.",
};

// viewportFit=cover lets the mobile bottom tab bar pad against the home
// indicator with env(safe-area-inset-bottom). The literal hex repeats the
// paper token from globals.css's @theme block because this is TS, not CSS —
// update both if the token ever changes.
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
      className={`${outfit.variable} ${inter.variable}`}
    >
      <body className="min-h-screen bg-paper text-ink">{children}</body>
    </html>
  );
}
