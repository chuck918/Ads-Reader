import { useEffect, useMemo, useState } from 'react'
import { Lock, Scale } from 'lucide-react'
import TopBar, { PageBody } from '../../components/TopBar'
import LoadingIndicator from '../../components/LoadingIndicator'
import { Alert, Badge, Card, EmptyState, Field, inputClass, Select } from '../../components/ui'
import { useInsights } from '../../contexts/InsightsContext'
import { getBenchmarks, PLATFORMS } from '../../services/clients'
import { previousMonthKey } from '../../utils/insights'
import { errorMessage, formatMonth, formatPercent, formatRoas } from '../../utils/format'

// higher: true when a bigger number is better. unit: how the prospect enters it.
const METRICS = [
  { key: 'ctr', label: 'Click-through rate', higher: true, format: formatPercent, unit: '%' },
  { key: 'conversion_rate', label: 'Conversion rate', higher: true, format: formatPercent, unit: '%' },
  { key: 'cpc', label: 'Cost per click', higher: false, format: (v) => v.toFixed(2), unit: 'money' },
  { key: 'cpm', label: 'Cost per 1,000 impressions', higher: false, format: (v) => v.toFixed(2), unit: 'money' },
  { key: 'cpa', label: 'Cost per conversion', higher: false, format: (v) => v.toFixed(2), unit: 'money' },
  { key: 'roas', label: 'Return on ad spend', higher: true, format: formatRoas, unit: 'x' },
]

function monthsBefore(key, count) {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 - (count - 1), 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// Where a value sits against the quartiles, with better/worse depending on the metric.
function verdict(metric, q, value) {
  if (value == null || Number.isNaN(value) || !q) return null
  const rank = value >= q.p75 ? 3 : value >= q.median ? 2 : value >= q.p25 ? 1 : 0
  const score = metric.higher ? rank : 3 - rank
  return [
    { label: 'Bottom quarter', tone: 'red' },
    { label: 'Below typical', tone: 'amber' },
    { label: 'Above typical', tone: 'blue' },
    { label: 'Top quarter', tone: 'green' },
  ][score]
}

export default function Benchmarks() {
  const { clients } = useInsights()
  const lastMonth = previousMonthKey()
  const [filters, setFilters] = useState({ start: monthsBefore(lastMonth, 3), end: lastMonth, industry: '', platform: '' })
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [prospect, setProspect] = useState({})

  const industries = useMemo(
    () => [...new Set(clients.map((c) => c.industry).filter(Boolean))].sort(),
    [clients],
  )
  const optedIn = clients.filter((c) => c.benchmark_opt_in).length

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    const timer = setTimeout(() => {
      getBenchmarks({ ...filters, industry: filters.industry.trim() })
        .then((r) => !cancelled && setResult(r))
        .catch((err) => !cancelled && setError(errorMessage(err, 'Could not load benchmarks')))
        .finally(() => !cancelled && setLoading(false))
    }, 300) // wait for typing in the industry box to pause
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [filters])

  const set = (field) => (event) => setFilters((prev) => ({ ...prev, [field]: event.target.value }))
  const hasData = result && Object.keys(result.metrics).length > 0

  return (
    <div>
      <TopBar title="Benchmarks" subtitle="Anonymous industry figures from clients who agreed to share" />
      <PageBody className="space-y-4" width="max-w-5xl">
        <Card>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Field label="From" htmlFor="b-start">
              <input id="b-start" type="month" value={filters.start} max={filters.end} onChange={set('start')} className={inputClass} />
            </Field>
            <Field label="To" htmlFor="b-end">
              <input id="b-end" type="month" value={filters.end} min={filters.start} max={lastMonth} onChange={set('end')} className={inputClass} />
            </Field>
            <Field label="Industry" htmlFor="b-industry">
              <input id="b-industry" list="b-industries" value={filters.industry} onChange={set('industry')} placeholder="All industries" className={inputClass} />
              <datalist id="b-industries">
                {industries.map((i) => (
                  <option key={i} value={i} />
                ))}
              </datalist>
            </Field>
            <Field label="Platform" htmlFor="b-platform">
              <Select id="b-platform" value={filters.platform} onChange={set('platform')}>
                <option value="">All platforms</option>
                {PLATFORMS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </Select>
            </Field>
          </div>
          <p className="mt-4 text-xs text-muted flex items-center gap-1.5">
            <Lock size={12} aria-hidden="true" />
            {optedIn} of {clients.length} clients share their figures. A group needs at least 3 before anything is shown, and no client is ever named.
            Turn sharing on per client on the Clients page, with their agreement.
          </p>
        </Card>

        <Alert status={error && { type: 'error', text: error }} />
        {loading && !result && <LoadingIndicator message="Loading benchmarks..." />}

        {result && !hasData && (
          <Card padded={false}>
            <EmptyState icon={Scale} title="Not enough clients in this group">
              {result.note} Try a wider date range, another industry, or all platforms.
            </EmptyState>
          </Card>
        )}

        {hasData && (
          <Card
            padded={false}
            title={`${filters.industry.trim() || 'All industries'} · ${result.platform_label}`}
            description={`${formatMonth(result.start)} to ${formatMonth(result.end)} · based on ${result.client_count} clients. Money figures assume the same currency.`}
            className={loading ? 'opacity-60' : ''}
          >
            <div className="px-5 pb-2 text-[13px] text-muted">
              Enter a prospect's figures to see where they rank. Use this to show a potential client where they could improve.
            </div>
            <ul className="divide-y divide-line">
              {METRICS.map((metric) => {
                const q = result.metrics[metric.key]
                const raw = prospect[metric.key]
                const value = raw === undefined || raw === '' ? null : Number(raw)
                const v = verdict(metric, q, value)
                return (
                  <li key={metric.key} className="px-5 py-4 grid grid-cols-1 md:grid-cols-[200px_1fr_190px] gap-4 items-center">
                    <div>
                      <p className="text-[13.5px] font-medium text-ink">{metric.label}</p>
                      <p className="text-xs text-muted">{metric.higher ? 'Higher is better' : 'Lower is better'}</p>
                    </div>
                    {q ? <RangeBar metric={metric} q={q} value={value} /> : <p className="text-sm text-muted">Not enough data</p>}
                    <div className="flex items-center gap-2 md:justify-end">
                      <label className="sr-only" htmlFor={`p-${metric.key}`}>Prospect's {metric.label}</label>
                      <input
                        id={`p-${metric.key}`}
                        type="number"
                        step="any"
                        min={0}
                        inputMode="decimal"
                        placeholder={metric.unit === 'money' ? 'Prospect' : `Prospect ${metric.unit}`}
                        value={raw ?? ''}
                        onChange={(e) => setProspect((prev) => ({ ...prev, [metric.key]: e.target.value }))}
                        className={`${inputClass} w-28 h-8 text-[13px]`}
                      />
                      {v ? <Badge tone={v.tone}>{v.label}</Badge> : <span className="w-[92px]" />}
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
        )}
      </PageBody>
    </div>
  )
}

// The middle half of clients (25th to 75th percentile) as a band, the median as a line,
// and the prospect as a dot.
function RangeBar({ metric, q, value }) {
  const values = [q.p25, q.median, q.p75, ...(value != null && !Number.isNaN(value) ? [value] : [])]
  const lo = Math.min(...values) * 0.85
  const hi = Math.max(...values) * 1.15 || 1
  const pos = (v) => `${((v - lo) / (hi - lo)) * 100}%`
  return (
    <div>
      <div className="relative h-6" aria-hidden="true">
        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
        <div className="absolute top-1/2 -translate-y-1/2 h-2.5 rounded-full bg-accent/20" style={{ left: pos(q.p25), width: `calc(${pos(q.p75)} - ${pos(q.p25)})` }} />
        <div className="absolute top-1/2 -translate-y-1/2 h-4 w-0.5 rounded bg-accent" style={{ left: pos(q.median) }} />
        {value != null && !Number.isNaN(value) && (
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-ink ring-2 ring-surface" style={{ left: pos(value) }} />
        )}
      </div>
      <div className="flex justify-between text-xs text-muted tabular-nums mt-1">
        <span>25%: {metric.format(q.p25)}</span>
        <span className="text-ink font-medium">Typical: {metric.format(q.median)}</span>
        <span>75%: {metric.format(q.p75)}</span>
      </div>
    </div>
  )
}
