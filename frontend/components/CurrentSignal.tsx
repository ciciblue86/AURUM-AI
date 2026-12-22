import { Panel, Rows } from "./ui";
import { price, text } from "@/lib/format";
import type { Signal } from "@/lib/types";

export default function CurrentSignal({ signal, connected }: { signal?: Signal; connected: boolean }) {
  // A signal is never shown when market data is stale or unavailable.
  const s = connected ? signal : undefined;
  const tone = s?.direction === "BUY" ? "text-up" : s?.direction === "SELL" ? "text-down" : "text-gold";
  return (
    <Panel title="Current signal" note={s ? `Expires ${s.expiresAt}` : "Suspended"}>
      <p className={`text-4xl font-semibold ${tone}`}>{s?.direction ?? "WAIT"}</p>
      {!s && <p className="mt-2 text-sm text-muted">{connected ? "Market data is live. Waiting for all entry conditions; see the latest analysis below." : "No fresh market data, so no signal is generated."}</p>}
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <Rows rows={[["Entry", price(s?.entry)], ["Stop loss", price(s?.sl)], ["Take profit 1", price(s?.tp1)], ["Take profit 2", price(s?.tp2)], ["Take profit 3", price(s?.tp3)]]} />
        <Rows rows={[["Risk to reward", s ? `1:${s.rr}` : "—"], ["Setup timeframe", text(s?.timeframe)], ["Confluence score", s ? `${s.confidence}/100` : "—"], ["Generated", text(s?.createdAt)]]} />
      </div>
      <div className="mt-4 border-t border-line pt-4">
        <Rows rows={[["Explanation", text(s?.explanation)], ["Invalidation", text(s?.invalidation)]]} />
      </div>
    </Panel>
  );
}
