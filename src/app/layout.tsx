import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-obsidian text-ink font-display antialiased selection:bg-acid selection:text-obsidian overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
