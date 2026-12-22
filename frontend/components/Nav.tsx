"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CandlestickChart, History, BarChart3, Settings } from "lucide-react";

const items = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/chart", label: "Chart", icon: CandlestickChart },
  { href: "/history", label: "History", icon: History },
  { href: "/performance", label: "Performance", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Nav() {
  const path = usePathname().replace(/(.)\/$/, "$1");
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-panel md:inset-y-0 md:right-auto md:w-56 md:flex-col md:border-r md:border-t-0">
      <div className="hidden px-5 py-6 text-lg font-semibold tracking-wide text-gold md:block">AURUM AI</div>
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs transition-colors md:flex-none md:flex-row md:gap-3 md:px-5 md:text-sm ${path === href ? "text-gold md:bg-base" : "text-muted hover:text-white"}`}>
          <Icon size={18} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
