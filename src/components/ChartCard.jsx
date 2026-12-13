// A titled card that gives its chart a fixed height to fill.
export default function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <section className={`bg-white h-[50vh] min-h-[320px] p-5 rounded-2xl shadow-sm transition-shadow hover:shadow-md flex flex-col ${className}`}>
      <header className="mb-2 shrink-0">
        <h2 className="text-xl font-semibold">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </header>
      <div className="flex-1 min-h-0">{children}</div>
    </section>
  )
}

export function ChartEmpty({ message }) {
  return (
    <div className="h-full flex items-center justify-center text-sm text-gray-500 text-center px-4">
      {message}
    </div>
  )
}
