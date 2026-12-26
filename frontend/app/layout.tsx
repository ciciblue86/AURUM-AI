import "./globals.css";
import type { Metadata } from "next";
import Nav from "@/components/Nav";
import { Plus_Jakarta_Sans } from "next/font/google";

const font = Plus_Jakarta_Sans({ subsets: ["latin"] });

export const metadata: Metadata = { title: "AURUM AI", description: "XAUUSD signal analysis" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={font.className}>
        <Nav />
        <main className="px-4 pb-24 pt-6 md:ml-56 md:px-8 md:pb-8">{children}</main>
      </body>
    </html>
  );
}
