export default function Card({ title, description, action, children, className = '', padded = true }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-surface ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-1">
          <div>
            {title && <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={padded ? 'p-5' : title || action ? 'pt-3' : ''}>{children}</div>
    </section>
  );
}
