import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Nav from "@/components/Nav";

const font = Plus_Jakarta_Sans({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AURUM AI", description: "Analisis dan signal XAUUSD", manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "AURUM AI", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#080D1A", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ms">
      <body className={font.className}>
        <Nav />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl border-t border-white/5 px-4 py-6 text-center text-xs text-muted">
          AURUM AI · Signal bukan nasihat kewangan dan tiada jaminan untung.
        </footer>
      </body>
    </html>
  );
}
