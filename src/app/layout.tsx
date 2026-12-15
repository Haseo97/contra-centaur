import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "CONTRA // CT Divergence & Receipt Engine",
  description:
    "Smart Money vs CT Crowd Divergence Radar, Live vs Hindsight Receipt Audit, and 30D Fade Simulator powered by Centaur API v2.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="bg-obsidian text-ink font-display antialiased selection:bg-acid selection:text-obsidian overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
