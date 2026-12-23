"use client";
import { useEffect, useState } from "react";
import { Panel, Rows } from "./ui";
import { useRows, local } from "@/lib/data";

const widget = (name: string, config: object) =>
  `https://s.tradingview.com/embed-widget/${name}/?locale=en#${encodeURIComponent(JSON.stringify({ colorTheme: "dark", isTransparent: true, width: "100%", height: "100%", ...config }))}`;

export default function Tools() {
  const [f, setF] = useState({ balance: 1000, risk: 1, sl: 100 });
  const [now, setNow] = useState<Date>();
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const row = useRows("market_candles?tf=eq.NEWS").rows[0];
  const upcoming: any[] = now ? (row?.candles ?? []).filter((e: any) => Date.parse(e.date) > now.getTime()) : [];
  const left = (d: string) => { const m = Math.floor((Date.parse(d) - now!.getTime()) / 60000); return `${Math.floor(m / 60)}j ${m % 60}m lagi`; };
  const lot = f.sl > 0 ? Math.floor(((f.balance * f.risk) / 100 / (f.sl * 10)) * 100) / 100 : 0;
  const session = (zone: string) => {
    if (!now) return "—";
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" }).format(now);
    const hour = Number(p.match(/(\d\d):/)?.[1]);
    return `${p} · ${!p.startsWith("S") && hour >= 8 && hour < 17 ? "BUKA" : "tutup"}`;
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Berita USD seterusnya" note={row ? `Forex Factory, dikemas kini ${local(row.updated_at)}` : "Belum ada data"}>
        {upcoming.length ? (
          <ul className="space-y-2">{upcoming.slice(0, 6).map((e, i) => (
            <li key={i} className="tile text-sm">
              <p className="flex justify-between gap-2"><span>{e.title}</span><span className={e.impact === "High" ? "text-down" : "text-gold"}>{e.impact}</span></p>
              <p className="text-xs text-muted">{local(e.date)} · {left(e.date)} · Ramalan {e.forecast || "-"} · Sebelum {e.previous || "-"}</p>
            </li>
          ))}</ul>
        ) : <p className="text-sm text-muted">{row ? "Tiada lagi berita USD penting minggu ini." : "Menunggu enjin mengambil data."}</p>}
      </Panel>
      <Panel title="Kalkulator lot" note="Andaian 1 lot = 100 oz">
        <div className="mb-4 grid grid-cols-3 gap-2">
          {([["balance", "Baki (USD)"], ["risk", "Risiko (%)"], ["sl", "SL (pips)"]] as const).map(([k, label]) => (
            <label key={k} className="text-xs text-muted">{label}
              <input type="number" value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} className="tile mt-1 block w-full text-base text-white" />
            </label>
          ))}
        </div>
        <Rows rows={[["Saiz lot", lot >= 0.01 ? lot.toFixed(2) : "Risiko terlalu kecil untuk 0.01 lot"], ["Jumlah risiko", `USD ${(lot * f.sl * 10).toFixed(2)}`]]} />
      </Panel>
      <Panel title="Sesi pasaran" note="Waktu tempatan setiap bandar">
        <Rows rows={[["Tokyo", session("Asia/Tokyo")], ["London", session("Europe/London")], ["New York", session("America/New_York")], ["Malaysia", now ? now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kuala_Lumpur" }) : "—"]]} />
      </Panel>
      <Panel title="Kalendar ekonomi (USD)" note="TradingView">
        <iframe title="Economic calendar" className="h-[460px] w-full border-0" src={widget("events", { countryFilter: "us", importanceFilter: "0,1" })} />
      </Panel>
      <Panel title="Ringkasan teknikal" note="TradingView, bukan signal AURUM">
        <iframe title="Technical summary" className="h-[460px] w-full border-0" src={widget("technical-analysis", { symbol: "OANDA:XAUUSD", interval: "15m" })} />
      </Panel>
    </div>
  );
}
