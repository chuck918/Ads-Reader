// A titled card that gives its chart a fixed height to fill.
export default function ChartCard({ title, subtitle, action, children, className = '', height = 'h-72' }) {
  return (
    <section className={`bg-surface rounded-xl shadow-card p-5 flex flex-col ${className}`}>
      <header className="flex items-start justify-between gap-3 mb-3 shrink-0">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {subtitle && <p className="text-[13px] text-muted mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </header>
      <div className={`${height} min-h-0 -mx-1`}>{children}</div>
    </section>
  )
}

export function ChartEmpty({ message }) {
  return <div className="h-full flex items-center justify-center text-sm text-muted text-center px-4">{message}</div>
}
