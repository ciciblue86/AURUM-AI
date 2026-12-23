import SignalNow from "./SignalNow";
import { price } from "@/lib/format";
import type { Signal } from "@/lib/types";

export default function CurrentSignal({ signal, connected, live }: { signal?: Signal & { tpHit?: number }; connected: boolean; live?: number }) {
  // A signal is never shown when market data is stale or unavailable.
  const s = connected ? signal : undefined;
  const sign = s?.direction === "SELL" ? -1 : 1;
  const tone = s?.direction === "BUY" ? "text-up" : s?.direction === "SELL" ? "text-down" : "text-gold";
  const pips = (v: number) => Math.round((v - (s?.entry ?? 0)) * sign * 10);
  return (
    <section className="glass p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Current signal</p>
          <p className={`text-5xl font-semibold ${tone}`}>{s?.direction ?? "WAIT"}</p>
        </div>
        {s && live !== undefined && (
          <p className={`text-2xl font-semibold ${pips(live) >= 0 ? "text-up" : "text-down"}`}>{pips(live) > 0 ? "+" : ""}{pips(live)} pips</p>
        )}
      </div>
      {!s ? (
        <p className="mt-3 text-sm text-muted">{connected ? "Waiting for entry conditions. The latest analysis below shows what is missing." : "No fresh market data, so no signal is shown."}</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {([["Entry", s.entry, ""], ["Stop loss", s.sl, `${pips(s.sl)} pips`], ["TP1", s.tp1, ""], ["TP2", s.tp2, ""], ["TP3", s.tp3, ""]] as const).map(([name, v, note], i) => (
              <div key={name} className={`tile ${i > 1 && (s.tpHit ?? 0) >= i - 1 ? "!border-up" : ""}`}>
                <p className="text-xs text-muted">{name}</p>
                <p className="text-lg">{price(Number(v))}</p>
                <p className="text-xs text-muted">{note || (i > 1 ? `+${pips(Number(v))} pips` : "\u00a0")}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm">{s.explanation}</p>
          <p className="mt-2 text-xs text-muted">Score {s.confidence}/100 · Risk to reward 1:{s.rr} · {s.createdAt} to {s.expiresAt} · Invalid if {s.invalidation}</p>
        </>
      )}
      <div className="mt-4"><SignalNow /></div>
    </section>
  );
}
