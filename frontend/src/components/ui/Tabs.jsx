// Pestañas controladas: tabs = [{ id, label, icon }]
export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="mb-6">
      <nav className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active === id}
            onClick={() => onChange(id)}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              active === id ? 'bg-surface text-slate-900 ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {Icon && <Icon className="size-4" />}
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
