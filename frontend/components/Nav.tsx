"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CandlestickChart, History, BarChart3, Settings, Wrench } from "lucide-react";

const items = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/chart", label: "Chart", icon: CandlestickChart },
  { href: "/history", label: "History", icon: History },
  { href: "/performance", label: "Performance", icon: BarChart3 },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Nav() {
  const path = usePathname().replace(/(.)\/$/, "$1");
  return (
    <nav className="glass fixed inset-x-2 bottom-2 z-10 flex p-1 md:inset-y-3 md:left-3 md:right-auto md:w-48 md:flex-col md:p-2">
      <img src="/logo.png" alt="AURUM AI" className="mx-auto my-4 hidden h-28 w-28 rounded-full md:block" />
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs transition-colors md:flex-none md:flex-row md:gap-3 rounded-xl md:px-4 md:text-sm ${path === href ? "bg-white/10 text-gold" : "text-muted hover:text-white"}`}>
          <Icon size={18} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
