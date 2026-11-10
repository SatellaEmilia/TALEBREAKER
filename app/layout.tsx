import type { Metadata } from "next";
import "./globals.css";
import "./cinematic.css";
import "./expansion.css";
import "./pixel.css";

export const metadata: Metadata = {
  title: "WANAKHADI — Legends Reawakened",
  description: "Enter a pixel art world of Thai literary legends. Build your deck, master turn-based battles, and write your own legend across thirty stages.",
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
