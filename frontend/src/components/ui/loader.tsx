export function Loader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex min-h-48 flex-col items-center justify-center gap-3 text-muted"
    >
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-[spin_1.5s_linear_infinite] rounded-full border-2 border-gray-200 border-t-primary motion-reduce:animate-none"
      />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
