"use client";
import { useEffect, useRef, useState } from "react";
import { createChart, ColorType } from "lightweight-charts";
import { Panel, Rows } from "./ui";
import { useRows, local, fresh } from "@/lib/data";
import Settings from "./SettingsForm";
import Tools from "./Tools";
import AiChat from "./AiChat";

function Chart() {
  const [tf, setTf] = useState("M15");
  const ref = useRef<HTMLDivElement>(null);
  const rsiRef = useRef<HTMLDivElement>(null), macdRef = useRef<HTMLDivElement>(null), atrRef = useRef<HTMLDivElement>(null);
  const row = useRows(`market_candles?tf=eq.${tf}`).rows[0];
  const g = useRows("trading_signals?status=eq.active&limit=1").rows[0];
  useEffect(() => {
    if (!ref.current || !row) return;
    const chart = createChart(ref.current, { autoSize: true, layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8A94A8" },
      grid: { vertLines: { color: "#1F2A3D" }, horzLines: { color: "#1F2A3D" } }, timeScale: { timeVisible: true } });
    const candles = chart.addCandlestickSeries({ upColor: "#3FB68B", downColor: "#E0626B", borderVisible: false });
    candles.setData(row.candles);
    for (const [n, color] of [[20, "#D6AD60"], [50, "#6C9BD2"], [200, "#B58AD6"]] as const) {
      let e = row.candles[0].close;
      chart.addLineSeries({ color, lineWidth: 1, title: `EMA ${n}`, priceLineVisible: false })
        .setData(row.candles.map((c: any) => ({ time: c.time, value: (e += (c.close - e) * 2 / (n + 1)) })));
    }
    if (g && fresh(row.updated_at))
      for (const [k, color] of [["entry", "#D6AD60"], ["sl", "#E0626B"], ["tp1", "#3FB68B"], ["tp2", "#3FB68B"], ["tp3", "#3FB68B"]])
        candles.createPriceLine({ price: Number(g[k]), color, title: k.toUpperCase() });
    const recent = row.candles.slice(-50);
    candles.createPriceLine({ price: Math.max(...recent.map((c: any) => c.high)), color: "#8A94A8", title: "Resistance" });
    candles.createPriceLine({ price: Math.min(...recent.map((c: any) => c.low)), color: "#8A94A8", title: "Support" });
    const closes: number[] = row.candles.map((c: any) => c.close);
    const ema = (x: number[], n: number) => { let e = x[0]; return x.map((v) => (e += (v - e) * 2 / (n + 1))); };
    let up = 0, down = 0;
    const rsi = closes.map((c, i) => { const d = i ? c - closes[i - 1] : 0, k = Math.min(i || 1, 14);
      up += (Math.max(d, 0) - up) / k; down += (Math.max(-d, 0) - down) / k; return up + down ? (100 * up) / (up + down) : 50; });
    const slow = ema(closes, 26), macd = ema(closes, 12).map((v, i) => v - slow[i]), signal = ema(macd, 9);
    const atr = ema(row.candles.map((c: any, i: number) => i ? Math.max(c.high - c.low, Math.abs(c.high - closes[i - 1]), Math.abs(c.low - closes[i - 1])) : c.high - c.low), 27);
    const subs = ([[rsiRef, [rsi], ["RSI 14"]], [macdRef, [macd, signal], ["MACD", "Signal"]], [atrRef, [atr], ["ATR 14"]]] as const).map(([el, lines, names]) => {
      const c = createChart(el.current!, { autoSize: true, layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8A94A8" },
        grid: { vertLines: { visible: false }, horzLines: { visible: false } }, timeScale: { timeVisible: true } });
      lines.forEach((l, j) => c.addLineSeries({ color: j ? "#6C9BD2" : "#D6AD60", lineWidth: 1, title: names[j] })
        .setData(row.candles.map((k: any, i: number) => ({ time: k.time, value: l[i] }))));
      return c;
    });
    return () => { chart.remove(); subs.forEach((c) => c.remove()); };
  }, [row?.updated_at, g?.id, tf]);
  return (
    <Panel title={`XAUUSD ${tf}`} note={row ? `Updated ${local(row.updated_at)}` : "No data yet"}>
      <div className="mb-3 flex gap-2">
        {["M5", "M15", "M30", "H1", "H4", "D1"].map((x) => (
          <button key={x} onClick={() => setTf(x)} className={`rounded-lg border px-3 py-1 text-sm ${x === tf ? "border-gold text-gold" : "border-line text-muted"}`}>{x}</button>
        ))}
      </div>
      <div ref={ref} className="h-[60vh]" />
      {[rsiRef, macdRef, atrRef].map((r, i) => <div key={i} ref={r} className="mt-2 h-32 border-t border-line" />)}
    </Panel>
  );
}

function LiveChart() {
  return (
    <Panel title="Live price" note="TradingView (OANDA feed, may differ slightly from signal prices)">
      <iframe title="Live XAUUSD chart" className="h-[60vh] w-full border-0"
        src="https://s.tradingview.com/widgetembed/?symbol=OANDA%3AXAUUSD&interval=5&theme=dark&timezone=Asia%2FKuala_Lumpur" />
    </Panel>
  );
}

function ChartPage() {
  return <><LiveChart /><Chart /></>;
}

function History() {
  const { rows, error } = useRows("trading_signals?order=created_at.desc&limit=200");
  const [filter, setFilter] = useState("Semua");
  const shown = rows.filter((r) => filter === "Semua" || r.direction === filter);
  return (
    <>
      <div className="flex gap-2">{["Semua", "BUY", "SELL"].map((x) => (
        <button key={x} onClick={() => setFilter(x)} className={`tile text-sm ${x === filter ? "text-gold" : "text-muted"}`}>{x}</button>
      ))}</div>
      {error && <p role="alert" className="text-down">{error}</p>}
      {!shown.length && <div className="glass p-8 text-center text-sm text-muted">Belum ada signal.</div>}
      <ul className="space-y-2">{shown.map((r) => (
        <li key={r.id} className="glass p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p><span className={`mr-3 font-semibold ${r.direction === "BUY" ? "text-up" : "text-down"}`}>{r.direction}</span>{r.entry}</p>
            <p className="text-xs text-muted">{local(r.created_at)}</p>
          </div>
          <p className="mt-1 text-sm text-muted">SL {r.sl} · TP {r.tp1} / {r.tp2} / {r.tp3}</p>
          <p className="mt-2 text-xs"><span className="rounded-full bg-white/10 px-2 py-1 uppercase">{r.status}</span><span className="ml-2 text-muted">TP kena {r.tp_hit} · Skor {r.score} · {r.reason.split("|")[0]}</span></p>
        </li>
      ))}</ul>
    </>
  );
}

function Performance() {
  const signals = useRows("trading_signals?order=created_at.asc&limit=1000").rows;
  const results = useRows("signal_results?order=closed_at.asc&limit=1000").rows.filter((r) => r.r !== null);
  let total = 0, peak = 0, dd = 0;
  for (const r of results) { total += Number(r.r); peak = Math.max(peak, total); dd = Math.max(dd, peak - total); }
  const n = results.length, wins = results.filter((r) => r.r > 0).length;
  const count = (f: (s: any) => boolean) => String(signals.filter(f).length);
  const group = (name: string): [string, string] => {
    const ids = new Set(signals.filter((s) => s.reason.startsWith(name)).map((s) => s.id));
    const rs = results.filter((r) => ids.has(r.signal_id));
    return [name, rs.length ? `${rs.length} trade, ${rs.reduce((a, r) => a + Number(r.r), 0).toFixed(2)}R` : "—"];
  };
  const cards = [["Jumlah hasil", `${total.toFixed(2)}R`], ["Win rate", n ? `${((wins / n) * 100).toFixed(1)}%` : "—"], ["Trade selesai", String(n)], ["Drawdown maks", `${dd.toFixed(2)}R`]];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map(([k, v]) => (
        <div key={k} className="glass p-4"><p className="text-xs text-muted">{k}</p><p className="mt-1 text-2xl font-semibold">{v}</p></div>
      ))}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Signal"><Rows rows={[["Jumlah", String(signals.length)], ["BUY", count((s) => s.direction === "BUY")], ["SELL", count((s) => s.direction === "SELL")],
          ["TP1 kena", count((s) => s.tp_hit >= 1)], ["TP2 kena", count((s) => s.tp_hit >= 2)], ["TP3 kena", count((s) => s.tp_hit >= 3)], ["Stop loss", count((s) => s.status === "sl")],
          ["Tamat tempoh", count((s) => s.status === "expired")], ["Terbatal", count((s) => s.status === "invalidated")], ["Kabur (tidak dikira)", count((s) => s.status === "ambiguous")]]} /></Panel>
        <Panel title="Ikut strategi"><Rows rows={["Break pullback M5", "Break pullback M15", "Liquidity sweep", "Order block", "FVG retest", "Previous day sweep", "EMA pullback", "OTE fib H4", "OTE fib H1"].map(group)} /></Panel>
      </div>
    </>
  );
}

export const views: Record<string, [string, () => JSX.Element]> = {
  chart: ["Chart", ChartPage], history: ["History", History], performance: ["Performance", Performance], settings: ["Settings", Settings], tools: ["Tools", Tools], ai: ["AI Analyst", AiChat],
};
