"use client";
import { views } from "./Views";

export default function View({ section }: { section: string }) {
  const [title, Body] = views[section];
  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <Body />
    </div>
  );
}
