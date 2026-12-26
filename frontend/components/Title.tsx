export default function Title({ title, note }: { title: string; note: string }) {
  return (
    <div className="px-1">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted">{note}</p>
    </div>
  );
}
