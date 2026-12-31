"use client";
import { views } from "./Views";
import Title from "./Title";

const notes: Record<string, string> = {
  ai: "Tanya AI tentang pasaran dan signal", chart: "Harga live dan paras signal", history: "Semua signal yang dijana", performance: "Keputusan sebenar, spread termasuk",
  tools: "Berita, kalkulator lot dan sesi", settings: "Strategi, risiko dan automasi",
};

export default function View({ section }: { section: string }) {
  const [title, Body] = views[section];
  return (
    <div className="space-y-4">
      <Title title={title} note={notes[section] ?? ""} />
      <Body />
    </div>
  );
}
