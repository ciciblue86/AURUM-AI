import { Panel, Rows } from "./ui";
import { price, text } from "@/lib/format";
import type { Market } from "@/lib/types";

export default function MarketOverview({ market: m }: { market?: Market }) {
  const change = m ? `${m.change.toFixed(2)} (${m.changePct.toFixed(2)}%)` : "—";
  return (
    <Panel title="Market overview" note={m?.connected ? "Connected" : "Not connected"}>
      <div className="grid gap-6 sm:grid-cols-[1fr_1fr_1fr]">
        <div>
          <p className="text-sm text-muted">XAUUSD</p>
          <p className="text-4xl font-semibold text-gold">{price(m?.price)}</p>
        </div>
        <Rows rows={[["Previous close", price(m?.prevClose)], ["Daily change", change], ["Session", text(m?.session)]]} />
        <Rows rows={[["Previous day high", price((m as any)?.pdh)], ["Previous day low", price((m as any)?.pdl)], ["Data source", text(m?.source)], ["Last updated", text(m?.updatedAt)]]} />
      </div>
    </Panel>
  );
}
