"use client";
import { useState } from "react";
import { Panel } from "./ui";
import { askAi, useRows, local } from "@/lib/data";

const ideas = ["Apa keadaan XAUUSD sekarang?", "Ada setup scalping yang berbaloi ditunggu?", "Strategi mana paling lemah setakat ini?"];

export default function AiChat() {
  const [pin, setPin] = useState("");
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState<{ me: boolean; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const reviews = useRows("ai_reviews?order=created_at.desc&limit=5").rows;
  const send = async (q = question) => {
    if (!q.trim() || busy) return;
    setBusy(true); setQuestion(""); setChat((c) => [...c, { me: true, text: q }]);
    try {
      const res = await askAi(pin, q);
      setChat((c) => [...c, { me: false, text: res.answer ?? res.error ?? "Tiada jawapan." }]);
    } catch {
      setChat((c) => [...c, { me: false, text: "Tidak dapat hubungi AI. Cuba lagi." }]);
    }
    setBusy(false);
  };
  return (
    <>
      <Panel title="Tanya AI" note="AI boleh silap. Bukan nasihat kewangan.">
        <input type="password" placeholder="Kata laluan" value={pin} onChange={(e) => setPin(e.target.value)} className="tile mb-3 w-full sm:w-64" />
        <div className="mb-3 flex flex-wrap gap-2">{ideas.map((i) => <button key={i} onClick={() => send(i)} className="tile text-xs text-muted">{i}</button>)}</div>
        <div className="space-y-2" aria-live="polite">
          {chat.map((m, i) => <p key={i} className={`tile whitespace-pre-wrap text-sm ${m.me ? "ml-10 text-gold" : "mr-10"}`}>{m.text}</p>)}
          {busy && <p className="text-sm text-muted">AI sedang menganalisis...</p>}
        </div>
        <div className="mt-3 flex gap-2">
          <input value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Taip soalan..." className="tile min-w-0 flex-1" />
          <button onClick={() => send()} disabled={busy} className="rounded-xl bg-gold px-5 font-semibold text-[#080D1A] disabled:opacity-50">Hantar</button>
        </div>
      </Panel>
      <Panel title="Semakan AI pada signal">
        {reviews.length ? reviews.map((r) => (
          <div key={r.signal_id} className="tile mb-2 text-sm"><p className="text-xs text-muted">{local(r.created_at)}</p><p className="whitespace-pre-wrap">{r.text}</p></div>
        )) : <p className="text-sm text-muted">Belum ada. Ia muncul selepas signal seterusnya.</p>}
      </Panel>
    </>
  );
}
