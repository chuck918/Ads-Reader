import { Change } from './ui'
import { Sparkline } from './Chart'

// change: from describeChange(), compared with the same number of days before.
// trend: daily values for a small line under the number. icon: a lucide icon component.
export default function MetricCard({ title, value, icon: Icon, change, trend, hint }) {
  return (
    <div className="bg-surface rounded-xl shadow-card p-4 flex flex-col min-w-0">
      <div className="flex items-center gap-2 text-[13px] text-muted">
        {Icon && <Icon size={15} strokeWidth={1.75} aria-hidden="true" />}
        <span className="truncate" title={hint}>{title}</span>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums truncate">{value}</span>
        {change !== undefined && <Change change={change} className="text-[13px] shrink-0" />}
      </div>
      {trend ? (
        <div className="mt-2 -mx-1 -mb-1 h-10" aria-hidden="true">
          <Sparkline data={trend} />
        </div>
      ) : (
        change !== undefined && <p className="mt-1 text-xs text-faint">vs previous period</p>
      )}
    </div>
  )
}
