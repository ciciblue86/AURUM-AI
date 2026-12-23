"use client";
import { useState } from "react";
import { rpc } from "@/lib/data";

const latest = () => rpc("latest_run") as Promise<string | null>;

export default function SignalNow() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const run = async () => {
    setBusy(true); setMessage("Menyemak pasaran...");
    try {
      const before = await latest();
      const result = await rpc("signal_now");
      if (result !== "OK") { setMessage(result === "LIMIT" ? "Had harian dicapai. Enjin tetap semak setiap 5 minit." : "Tunggu 90 saat sebelum tekan lagi."); setBusy(false); return; }
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 5000));
        if ((await latest()) !== before) { window.location.reload(); return; }
      }
      setMessage("Tiada keputusan baru. Pasaran mungkin tutup atau enjin lambat.");
    } catch (e) { setMessage((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={run} disabled={busy} className="rounded-xl bg-gold px-5 py-2 font-semibold text-[#080D1A] disabled:opacity-50">{busy ? "Sebentar..." : "Signal Now"}</button>
      <p role="status" className="text-sm text-muted">{message}</p>
    </div>
  );
}
