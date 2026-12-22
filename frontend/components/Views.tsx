"use client";
import { useEffect, useRef, useState } from "react";
import { createChart, ColorType } from "lightweight-charts";
import { Panel, Rows } from "./ui";
import { useRows, local, fresh } from "@/lib/data";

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
  return (
    <Panel title="Signals" note={error || `${rows.length} shown`}>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead className="text-muted"><tr>{["Time", "Side", "Entry", "SL", "TP1", "TP2", "TP3", "Score", "Status", "TP hit"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-line">
              {[local(r.created_at), r.direction, r.entry, r.sl, r.tp1, r.tp2, r.tp3, r.score, r.status, r.tp_hit].map((v, i) => <td key={i} className="p-2">{v}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {!rows.length && <p className="text-sm text-muted">No signals yet. They appear when all entry conditions are met.</p>}
    </Panel>
  );
}

function Performance() {
  const signals = useRows("trading_signals?order=created_at.asc&limit=1000").rows;
  const results = useRows("signal_results?order=closed_at.asc&limit=1000").rows.filter((r) => r.r !== null);
  const waits = useRows("market_analysis?direction=eq.WAIT&select=id&order=id.desc&limit=1000").rows.length;
  let total = 0, peak = 0, dd = 0;
  for (const r of results) { total += Number(r.r); peak = Math.max(peak, total); dd = Math.max(dd, peak - total); }
  const n = results.length, wins = results.filter((r) => r.r > 0).length;
  const count = (f: (s: any) => boolean) => String(signals.filter(f).length);
  const group = (name: string) => {
    const ids = new Set(signals.filter((s) => s.reason.startsWith(name)).map((s) => s.id));
    const rs = results.filter((r) => ids.has(r.signal_id));
    return `${rs.length} closed, ${rs.reduce((a, r) => a + Number(r.r), 0).toFixed(2)}R`;
  };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title="Signals"><Rows rows={[["Total", String(signals.length)], ["BUY", count((s) => s.direction === "BUY")], ["SELL", count((s) => s.direction === "SELL")],
        ["WAIT analyses (max 1000)", String(waits)], ["TP1 reached", count((s) => s.tp_hit >= 1)], ["TP2 reached", count((s) => s.tp_hit >= 2)], ["TP3 reached", count((s) => s.tp_hit >= 3)],
        ["Stop loss", count((s) => s.status === "sl")], ["Expired", count((s) => s.status === "expired")], ["Invalidated", count((s) => s.status === "invalidated")], ["Ambiguous (excluded)", count((s) => s.status === "ambiguous")]]} /></Panel>
      <Panel title="Results (spread included)" note="R = multiple of risk"><Rows rows={[["Closed trades", String(n)], ["Win rate", n ? `${(wins / n * 100).toFixed(1)}%` : "—"],
        ["Loss rate", n ? `${((n - wins) / n * 100).toFixed(1)}%` : "—"], ["Average outcome", n ? `${(total / n).toFixed(2)}R` : "—"], ["Maximum drawdown", `${dd.toFixed(2)}R`],
        ["Average target 1", signals.length ? `1:${(signals.reduce((a, s) => a + Number(s.rr), 0) / signals.length).toFixed(1)}` : "—"],
        ["Break, pullback, entry", group("Break pullback")], ["M15 liquidity sweep", group("Liquidity sweep")], ["M15 FVG retest", group("FVG retest")], ["M15 break of structure", group("Break of structure")]]} /></Panel>
    </div>
  );
}

function Settings() {
  return (
    <Panel title="Settings">
      <p className="text-sm text-muted">This dashboard is public and read only. Change settings in the Supabase Table Editor: <b>user_settings</b> (auto, threshold, sl_atr, min_rr, expiry_hours, spread) and <b>telegram_settings</b> (enabled, chat_id). API keys are stored as GitHub Actions secrets.</p>
    </Panel>
  );
}

export const views: Record<string, [string, () => JSX.Element]> = {
  chart: ["Chart", ChartPage], history: ["History", History], performance: ["Performance", Performance], settings: ["Settings", Settings],
};
