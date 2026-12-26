"use client";
import Title from "@/components/Title";
import MarketOverview from "@/components/MarketOverview";
import TimeframeGrid from "@/components/TimeframeGrid";
import CurrentSignal from "@/components/CurrentSignal";
import { useRows, local, fresh } from "@/lib/data";

export default function Overview() {
  const a = useRows("market_analysis?order=created_at.desc&limit=1");
  const g = useRows("trading_signals?status=eq.active&order=created_at.desc&limit=1").rows[0];
  const row = a.rows[0], connected = fresh(row?.created_at), d = row?.data;
  const frames = d && Object.fromEntries(Object.entries<any>(d.frames).map(([k, v]) => [k, { ...v, analysedAt: local(v.analysedAt) }]));
  return (
    <div className="space-y-4">
      <Title title="Overview" note="Signal dan analisis XAUUSD" />
      {a.error && <p role="alert" className="text-down">{a.error}</p>}
      {row && !connected && <p role="alert" className="text-down">Data is stale (market closed or engine stopped). Signals are suspended.</p>}
      <MarketOverview market={d && { ...d.market, connected, updatedAt: local(d.market.updatedAt) }} />
      <CurrentSignal live={d?.market.price} connected={connected} signal={g && { ...g, timeframe: g.reason.match(/^[^|]*\b(H4|H1|M5)\b/)?.[1] ?? "M15", confidence: g.score, createdAt: local(g.created_at), tpHit: g.tp_hit,
        expiresAt: local(g.expires_at), explanation: g.reason, invalidation: `Price reaches ${g.sl} or H1 turns against the signal` }} />
      {connected && <p className="text-sm text-muted">Latest analysis: {d.note}</p>}
      <section className="glass overflow-hidden p-2">
        <iframe title="Live XAUUSD chart" className="h-[420px] w-full rounded-xl border-0"
          src="https://s.tradingview.com/widgetembed/?symbol=OANDA%3AXAUUSD&interval=5&theme=dark&timezone=Asia%2FKuala_Lumpur" />
      </section>
      <TimeframeGrid data={frames} />
    </div>
  );
}
