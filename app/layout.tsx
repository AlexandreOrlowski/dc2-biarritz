import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Julia — Eau de parfum",
  description: "Le rouge à fleur de peau. Découvrez le flacon de Julia, une nouvelle eau de parfum à retrouver le 4 février 2027.",
};

export const viewport: Viewport = {
  themeColor: "#67080e",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
