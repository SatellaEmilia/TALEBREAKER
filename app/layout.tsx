import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./cinematic.css";
import "./expansion.css";
import "./pixel.css";
import "./classes.css";
import "./roguelike.css";
import "./menu.css";
import "./combat-guide.css";
import "./reading.css";
import "./mobile-layout.css";
import "./music-settings.css";
import "./compendium.css";
import "./game-select.css";
import "./wardrobe.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "TALEBREAKERS — Legends Reawakened",
  description: "Five Thai literary legends and 150 original cards. Play all thirty stages solo or in online co-op. Join a friend as a guest or sign in.",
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
