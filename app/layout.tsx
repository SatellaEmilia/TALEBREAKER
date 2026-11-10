import type { Metadata } from "next";
import "./globals.css";
import "./cinematic.css";
import "./expansion.css";
import "./pixel.css";
import "./classes.css";

export const metadata: Metadata = {
  title: "WANAKHADI — Legends Reawakened",
  description: "Choose from five Thai literary legends and 150 original cards. Build your deck and battle across thirty pixel art stages.",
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
