// Pestañas controladas: tabs = [{ id, label, icon }]
export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="mb-6 border-b border-slate-200">
      <nav className="-mb-px flex gap-6 overflow-x-auto" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active === id}
            onClick={() => onChange(id)}
            className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition ${
              active === id
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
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
