"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, CandlestickChart, History, BarChart3, Settings, Wrench, Menu, X, Download, Sparkles } from "lucide-react";

const items = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/chart", label: "Chart", icon: CandlestickChart },
  { href: "/history", label: "History", icon: History },
  { href: "/performance", label: "Performance", icon: BarChart3 },
  { href: "/ai", label: "AI", icon: Sparkles },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Nav() {
  const path = usePathname().replace(/(.)\/$/, "$1");
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState<any>(null);
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js");
    const save = (e: Event) => { e.preventDefault(); setPrompt(e); };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("beforeinstallprompt", save);
    window.addEventListener("keydown", escape);
    return () => { window.removeEventListener("beforeinstallprompt", save); window.removeEventListener("keydown", escape); };
  }, []);
  useEffect(() => setOpen(false), [path]);
  const links = (cls: string) => items.map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl ${cls} ${path === href ? "bg-white/10 text-gold" : "text-muted hover:text-white"}`}>
      <Icon size={17} aria-hidden />{label}
    </Link>
  ));
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#080D1A]/80 backdrop-blur-xl" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-10 w-10 rounded-full" />
            <span className="font-semibold tracking-[0.2em]">AURUM <span className="text-gold">AI</span></span>
          </Link>
          <nav className="hidden gap-1 lg:flex">{links("px-3 py-2 text-sm")}</nav>
          <button onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open} className="rounded-xl p-2 text-muted hover:text-white lg:hidden"><Menu /></button>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="ml-auto flex h-full w-72 flex-col gap-1 border-l border-white/10 bg-[#0C1220] p-4" style={{ paddingTop: "calc(env(safe-area-inset-top) + 1rem)" }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <img src="/logo.png" alt="AURUM AI" className="h-16 w-16 rounded-full" />
              <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="p-2 text-muted"><X /></button>
            </div>
            {links("px-4 py-3")}
            {prompt ? (
              <button onClick={() => { prompt.prompt(); setPrompt(null); }} className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-gold py-3 font-semibold text-[#080D1A]"><Download size={17} />Pasang app</button>
            ) : (
              <p className="mt-auto text-xs text-muted">iPhone: tekan Share di Safari, kemudian Add to Home Screen.</p>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
