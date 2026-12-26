import { price, text } from "@/lib/format";
import type { Market } from "@/lib/types";

export default function MarketOverview({ market: m }: { market?: Market & { pdh?: number; pdl?: number } }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 px-1">
      <div>
        <p className="text-xs text-muted">XAUUSD · {m?.connected ? "Live" : "Tidak bersambung"}</p>
        <p className="text-5xl font-light tracking-tight">{price(m?.price)}</p>
        <p className={`text-sm ${(m?.change ?? 0) >= 0 ? "text-up" : "text-down"}`}>{m ? `${m.change.toFixed(2)} (${m.changePct.toFixed(2)}%)` : "—"}</p>
      </div>
      <p className="text-right text-xs leading-6 text-muted">
        Tutup semalam {price(m?.prevClose)} · High {price(m?.pdh)} · Low {price(m?.pdl)}<br />
        {text(m?.session)} · {text(m?.source)} · {text(m?.updatedAt)}
      </p>
    </header>
  );
}
