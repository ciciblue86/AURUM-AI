"use client";
import { useEffect, useState } from "react";

const URL = "https://uceichfyaldibnrafpjg.supabase.co/rest/v1/";
// Public anon key: Row Level Security allows it to read market data and signals only.
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjZWljaGZ5YWxkaWJucmFmcGpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5MjcyMTYsImV4cCI6MjExMzUwMzIxNn0.KvUcldU_ui2GlIHdCa4fjeq4MRJyyPIq1f0Pf78-NvY";

export function useRows(path: string) {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    const load = () =>
      fetch(URL + path, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, cache: "no-store" })
        .then((r) => { if (!r.ok) throw new Error(`Database error ${r.status}`); return r.json(); })
        .then((d) => { setRows(d); setError(""); })
        .catch((e) => { setRows([]); setError(e.message); });
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [path]);
  return { rows, error };
}
export const local = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur" });
export const fresh = (s?: string) => !!s && Date.now() - Date.parse(s) < 15 * 60000;
export async function rpc(name: string, body: object = {}) {
  const r = await fetch(URL + "rpc/" + name, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`Ralat database ${r.status}`);
  return r.json();
}
export async function askAi(pin: string, question: string): Promise<{ answer?: string; error?: string }> {
  const r = await fetch(URL.replace("/rest/v1/", "/functions/v1/ai"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin, question }) });
  return r.json();
}
