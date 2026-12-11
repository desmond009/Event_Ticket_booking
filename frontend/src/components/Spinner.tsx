export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-16 text-ink-soft">
      <span className="size-9 animate-spin rounded-full border-4 border-line border-t-coral" aria-hidden />
      <span className="text-sm">{label}</span>
    </div>
  );
}
