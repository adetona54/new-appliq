import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Brand typography (CLAUDE.md §4). next/font self-hosts these — no runtime
// request to Google Fonts, which matters on the inconsistent connections our
// students are on. Each exposes a CSS var consumed by tailwind.config.ts.
const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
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
      className={`${geist.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-paper text-ink">{children}</body>
    </html>
  );
}
