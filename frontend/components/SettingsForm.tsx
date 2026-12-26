"use client";
import { useEffect, useState } from "react";
import { Panel } from "./ui";
import { rpc } from "@/lib/data";

const strategies = [["bpe_m5", "Break, Pullback, Entry (M5) - lebih kerap"], ["bpe_m15", "Break, Pullback, Entry (M15)"], ["sweep", "Liquidity sweep (M15)"], ["ob", "Order block retest (M15)"], ["fvg", "Fair value gap retest (M15)"], ["pdhl", "Previous day high/low sweep"], ["ema", "EMA20 pullback (M15)"], ["ote", "ZigZag + Fibonacci OTE + FVG (H4/H1)"]];
const fields = [["tp1", "TP1 (pips)"], ["tp2", "TP2 (pips)"], ["tp3", "TP3 (pips)"], ["sl_pips", "SL tetap (pips), 0 = automatik"], ["threshold", "Skor minimum (65-100)"], ["expiry_hours", "Tempoh signal (jam)"], ["sl_atr", "SL automatik minimum (x ATR)"], ["spread", "Spread (USD)"]];

export default function SettingsForm() {
  const [s, setS] = useState<any>();
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => { rpc("get_settings").then(setS).catch((e) => setMessage(e.message)); }, []);
  if (!s) return <Panel title="Settings"><p className="text-sm text-muted">{message || "Memuatkan..."}</p></Panel>;
  const set = (k: string, v: unknown) => setS({ ...s, [k]: v });
  const check = (label: string, on: boolean, change: (v: boolean) => void) => (
    <label key={label} className="tile flex items-center gap-3 text-sm">
      <input type="checkbox" className="h-4 w-4 accent-[#D6AD60]" checked={on} onChange={(e) => change(e.target.checked)} />{label}
    </label>
  );
  const save = () => rpc("save_settings", { pin, s }).then(setMessage).catch((e) => setMessage(e.message));
  const select = (k: string, label: string, options: string[]) => (
    <label className="text-xs text-muted">{label}
      <select value={s[k]} onChange={(e) => set(k, e.target.value)} className="tile mt-1 block w-full bg-[#101827] text-base text-white">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
  const preset = (values: object) => { setS({ ...s, ...values }); setMessage("Preset diisi. Tekan Simpan."); };
  return (
    <div className="space-y-4">
      <Panel title="Mod">
        <div className="mb-3 flex gap-2">
          <button onClick={() => preset({ dir_tf: "H1", setup_tf: "M5", require_mid: false, tp1: 30, tp2: 50, tp3: 70, sl_pips: 50, expiry_hours: 1 })} className="tile text-sm">Scalping</button>
          <button onClick={() => preset({ dir_tf: "H4", setup_tf: "M15", require_mid: true, tp1: 60, tp2: 100, tp3: 150, sl_pips: 0, expiry_hours: 4 })} className="tile text-sm">Normal</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {select("dir_tf", "Arah ikut timeframe", ["H4", "H1", "M15"])}
          {select("setup_tf", "Setup FVG/EMA/sweep/OB pada", ["M15", "M5"])}
          {check("Wajib sokongan timeframe bawah arah", s.require_mid ?? true, (v) => set("require_mid", v))}
          {check("Wajib confirmation M5", s.m5_confirm ?? true, (v) => set("m5_confirm", v))}
        </div>
      </Panel>
      <Panel title="Strategi">
        <div className="grid gap-2">{strategies.map(([k, label]) => check(label, s.strategies.includes(k), (v) => set("strategies", v ? [...s.strategies, k] : s.strategies.filter((x: string) => x !== k))))}</div>
      </Panel>
      <Panel title="Sasaran dan risiko">
        <div className="grid gap-3 sm:grid-cols-3">
          {fields.map(([k, label]) => (
            <label key={k} className="text-xs text-muted">{label}
              <input type="number" value={s[k]} onChange={(e) => set(k, e.target.value)} className="tile mt-1 block w-full text-base text-white" />
            </label>
          ))}
        </div>
      </Panel>
      <Panel title="Automasi">
        <div className="grid gap-2 sm:grid-cols-2">
          {check("Jana signal automatik", s.auto, (v) => set("auto", v))}
          {check("Notifikasi Telegram", s.notify, (v) => set("notify", v))}
        </div>
      </Panel>
      <div className="glass flex flex-wrap items-center gap-3 p-4">
        <input type="password" placeholder="Kata laluan" value={pin} onChange={(e) => setPin(e.target.value)} className="tile" />
        <button onClick={save} className="rounded-xl bg-gold px-5 py-2 font-semibold text-[#080D1A]">Simpan</button>
        <p role="status" className="text-sm text-muted">{message}</p>
      </div>
    </div>
  );
}
