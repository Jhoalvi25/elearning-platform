export default function StatCard({ icon: Icon, label, value, hint, loading }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{label}</p>
        {Icon && <Icon className="size-4 shrink-0 text-slate-400" />}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
        {loading ? <span className="inline-block h-8 w-12 animate-pulse rounded-md bg-slate-100" /> : value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
