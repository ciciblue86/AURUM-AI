import { price, text } from "@/lib/format";
import type { TimeframeView } from "@/lib/types";

export default function TimeframeGrid({ data = {} }: { data?: Record<string, TimeframeView> }) {
  return (
    <section className="glass overflow-x-auto px-5 py-3">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="text-xs text-muted"><tr>{["TF", "Arah", "EMA", "Struktur", "Momentum", "Support", "Resistance"].map((h) => <th key={h} className="py-2 pr-5 font-normal">{h}</th>)}</tr></thead>
        <tbody>{["H4", "H1", "M30", "M15", "M5"].map((tf) => {
          const d = data[tf];
          const tone = d?.bias === "Bullish" ? "text-up" : d?.bias === "Bearish" ? "text-down" : "text-muted";
          return (
            <tr key={tf} className="border-t border-white/5">
              <td className="py-2 pr-5 font-semibold">{tf}</td>
              <td className={`pr-5 ${tone}`}>{text(d?.bias)}</td>
              <td className="pr-5">{text(d?.ema)}</td>
              <td className="pr-5">{text(d?.structure)}</td>
              <td className="pr-5 text-muted">{text(d?.momentum)}</td>
              <td className="pr-5">{price(d?.support)}</td>
              <td>{price(d?.resistance)}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </section>
  );
}
