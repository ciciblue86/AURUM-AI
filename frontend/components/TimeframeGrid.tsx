import { Panel, Rows } from "./ui";
import { price, text } from "@/lib/format";
import type { TimeframeView } from "@/lib/types";

const frames = [
  ["H4", "Main direction"], ["H1", "Structure and trend"], ["M30", "Liquidity and levels"],
  ["M15", "Setup"], ["M5", "Entry confirmation"],
] as const;

export default function TimeframeGrid({ data = {} }: { data?: Record<string, TimeframeView> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {frames.map(([tf, role]) => {
        const d = data[tf];
        const tone = d?.bias === "Bullish" ? "text-up" : d?.bias === "Bearish" ? "text-down" : "text-muted";
        return (
          <Panel key={tf} title={tf} note={role}>
            <p className={`mb-3 text-lg font-semibold ${tone}`}>{d?.bias ?? "No data"}</p>
            <Rows rows={[
              ["Trend", text(d?.trend)], ["EMA", text(d?.ema)], ["Structure", text(d?.structure)],
              ["Momentum", text(d?.momentum)], ["Support", price(d?.support)],
              ["Resistance", price(d?.resistance)], ["Analysed", text(d?.analysedAt)],
            ]} />
          </Panel>
        );
      })}
    </div>
  );
}
