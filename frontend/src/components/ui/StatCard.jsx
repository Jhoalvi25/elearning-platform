export default function StatCard({ icon: Icon, label, value, hint, loading }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="rounded-lg bg-indigo-50 p-2">
            <Icon className="size-5 text-indigo-600" />
          </div>
        )}
        <p className="text-sm font-medium text-slate-500">{label}</p>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
        {loading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-slate-100" /> : value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
