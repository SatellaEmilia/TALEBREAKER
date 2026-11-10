import type { Metadata } from "next";
import "./globals.css";
import "./cinematic.css";
import "./expansion.css";
import "./pixel.css";
import "./classes.css";
import "./roguelike.css";
import "./menu.css";
import "./combat-guide.css";
import "./reading.css";

export const metadata: Metadata = {
  title: "TALEBREAKERS — Legends Reawakened",
  description: "Five Thai literary legends, 150 original cards, branching routes, relics and potions. A pixel art deck-building odyssey across thirty floors. No login needed.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
