import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, CircleAlert, CircleCheck, FileClock, PlugZap, RefreshCw, Search, TrendingDown } from 'lucide-react'
import TopBar, { PageBody } from '../../components/TopBar'
import DateRangePicker from '../../components/DateRangePicker'
import { Badge, Button, Card, Change, DataTable, EmptyState, Skeleton, STATUS_TONES } from '../../components/ui'
import { useInsights } from '../../contexts/InsightsContext'
import { useTheme } from '../../contexts/ThemeContext'
import useSort from '../../hooks/useSort'
import { getPortfolio, platformLabel } from '../../services/clients'
import { STATUS_LABELS } from '../../services/reports'
import { platformColor } from '../../utils/chartColors'
import {
  describeChange,
  errorMessage,
  formatCurrency,
  formatDecimal,
  formatMonth,
  formatRatio,
  formatRoas,
  formatTimestamp,
} from '../../utils/format'

const sortValue = (row, key) => (key === 'name' ? row.name : key === 'budget_pct' ? row.budget_pct : row.totals[key])

// Every client at a glance: results, what needs attention, and report status.
export default function Portfolio() {
  const { dateRange, setDateRange, setSelectedClientId } = useInsights()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setError(null)
    getPortfolio(dateRange)
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(errorMessage(err, 'Could not load your clients')))
    return () => {
      cancelled = true
    }
  }, [dateRange, reloadKey])

  const rows = useMemo(
    () => (data?.clients ?? []).filter((c) => !query || c.name.toLowerCase().includes(query.toLowerCase())),
    [data, query],
  )
  const { sorted, sort, onSort } = useSort(rows, { key: 'spend', dir: 'desc' }, sortValue)

  const openDashboard = (client) => {
    setSelectedClientId(client.id)
    navigate('/home')
  }

  const attention = useMemo(() => buildAttention(data), [data])
  const clientName = (id) => data?.clients.find((c) => c.id === id)?.name ?? `Client ${id}`

  const columns = [
    {
      key: 'name',
      label: 'Client',
      sortable: true,
      render: (c) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate max-w-[240px]">{c.name}</p>
          <p className="flex items-center gap-1.5 mt-0.5 text-xs text-muted">
            {c.platforms.map((p) => (
              <span key={p} className="h-1.5 w-1.5 rounded-full" style={{ background: platformColor(theme, p) }} title={platformLabel(p)} />
            ))}
            <span className="truncate">{c.industry || 'No industry set'}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'spend',
      label: 'Spend',
      align: 'right',
      sortable: true,
      render: (c) => <Metric value={formatCurrency(c.totals.spend, c.currency)} change={describeChange('spend', c.changes.spend)} />,
    },
    {
      key: 'conversions',
      label: 'Conversions',
      align: 'right',
      sortable: true,
      render: (c) => <Metric value={formatDecimal(c.totals.conversions)} change={describeChange('conversions', c.changes.conversions)} />,
    },
    {
      key: 'cpa',
      label: 'Cost / conv.',
      align: 'right',
      sortable: true,
      render: (c) => <Metric value={formatRatio(c.totals.cpa, (v) => formatCurrency(v, c.currency))} change={describeChange('cpa', c.changes.cpa)} />,
    },
    { key: 'roas', label: 'ROAS', align: 'right', sortable: true, render: (c) => <Metric value={formatRoas(c.totals.roas)} change={describeChange('roas', c.changes.roas)} /> },
    {
      key: 'budget_pct',
      label: 'Budget used',
      align: 'right',
      sortable: true,
      render: (c) => <Pacing pct={c.budget_pct} />,
    },
    {
      key: 'report',
      label: 'Latest report',
      render: (c) =>
        c.latest_report ? (
          <Link
            to={`/reports/${c.latest_report.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-2 hover:underline"
          >
            <span className="text-[13px] text-ink whitespace-nowrap">{formatMonth(c.latest_report.period)}</span>
            <Badge tone={STATUS_TONES[c.latest_report.status]}>{STATUS_LABELS[c.latest_report.status]}</Badge>
          </Link>
        ) : (
          <span className="text-faint">None yet</span>
        ),
    },
    {
      key: 'sync',
      label: 'Data',
      render: (c) =>
        c.accounts === 0 ? (
          <Badge>No accounts</Badge>
        ) : c.failing_accounts.length ? (
          <Badge tone="red" dot>Sync failing</Badge>
        ) : (
          <span className="text-xs text-muted whitespace-nowrap" title="Last synced">{formatTimestamp(c.last_synced_at)}</span>
        ),
    },
  ]

  const totalConversions = data?.clients.reduce((n, c) => n + c.totals.conversions, 0) ?? 0

  return (
    <div>
      <TopBar title="All clients" subtitle="How every client is doing, and what needs your attention">
        <DateRangePicker value={dateRange} onDateRangeChange={setDateRange} />
      </TopBar>
      <PageBody className="space-y-4">
        {error && (
          <Card padded={false}>
            <EmptyState icon={CircleAlert} title="Couldn't load your clients" action={<Button variant="secondary" icon={RefreshCw} onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>}>
              {error}
            </EmptyState>
          </Card>
        )}

        {!data && !error && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="bg-surface rounded-xl shadow-card p-4 space-y-3">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-7 w-16" />
              </div>
            ))}
          </div>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Stat icon={Building2} label="Active clients" value={data.clients.length} />
              <Stat icon={CircleCheck} label="Conversions, all clients" value={formatDecimal(totalConversions)} />
              <Stat icon={FileClock} label="Drafts to review" value={data.drafts_waiting.length} tone={data.drafts_waiting.length ? 'warning' : null} />
              <Stat
                icon={PlugZap}
                label="Accounts failing to sync"
                value={data.clients.reduce((n, c) => n + c.failing_accounts.length, 0)}
                tone={data.clients.some((c) => c.failing_accounts.length) ? 'negative' : null}
              />
            </div>

            {(attention.length > 0 || data.drafts_waiting.length > 0) && (
              <Card title="Needs attention" description="Fix data problems before approving reports">
                <ul className="divide-y divide-line -my-2">
                  {data.drafts_waiting.slice(0, 5).map((d) => (
                    <AttentionItem key={`d${d.id}`} tone="warning" icon={FileClock} to={`/reports/${d.id}`}>
                      {formatMonth(d.period)} report for <strong className="font-medium">{clientName(d.client_id)}</strong> is waiting for review
                    </AttentionItem>
                  ))}
                  {attention.map((a, i) => (
                    <AttentionItem key={i} tone={a.tone} icon={a.icon} to={a.to} onClick={a.client ? () => setSelectedClientId(a.client) : undefined}>
                      {a.text}
                    </AttentionItem>
                  ))}
                </ul>
              </Card>
            )}

            <Card
              padded={false}
              title="Clients"
              description="Amounts are in each client's own currency. Changes compare with the same number of days before."
              actions={
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search clients"
                    aria-label="Search clients"
                    className="h-8 w-48 pl-8 pr-2.5 rounded-lg border border-line bg-surface text-[13px] text-ink placeholder:text-faint focus:outline-none focus:border-accent"
                  />
                </div>
              }
            >
              {data.clients.length === 0 ? (
                <EmptyState icon={Building2} title="No clients yet" action={<Button onClick={() => navigate('/clients')}>Add a client</Button>}>
                  Add your first client and link their ad accounts.
                </EmptyState>
              ) : (
                <DataTable columns={columns} rows={sorted} rowKey={(c) => c.id} sort={sort} onSort={onSort} onRowClick={openDashboard} empty="No clients match." />
              )}
            </Card>
          </>
        )}
      </PageBody>
    </div>
  )
}

function buildAttention(data) {
  if (!data) return []
  const items = []
  for (const c of data.clients) {
    for (const a of c.failing_accounts) {
      items.push({ tone: 'negative', icon: PlugZap, to: '/clients', text: <><strong className="font-medium">{c.name}</strong>: “{a.name}” failed to sync. {a.error}</> })
    }
    if (c.accounts === 0) {
      items.push({ tone: 'muted', icon: PlugZap, to: '/clients', text: <><strong className="font-medium">{c.name}</strong> has no ad accounts linked yet</> })
    } else if (c.totals.spend === 0) {
      items.push({ tone: 'muted', icon: CircleAlert, to: '/home', client: c.id, text: <><strong className="font-medium">{c.name}</strong> had no ad spend in these dates</> })
    }
    if (c.changes.cpa != null && c.changes.cpa >= 25 && c.totals.conversions >= 5) {
      items.push({
        tone: 'negative',
        icon: TrendingDown,
        to: '/home',
        client: c.id,
        text: <><strong className="font-medium">{c.name}</strong>: cost per conversion up {Math.round(c.changes.cpa)}% to {formatCurrency(c.totals.cpa, c.currency)}</>,
      })
    }
    if (c.budget_pct != null && (c.budget_pct > 110 || c.budget_pct < 70)) {
      items.push({
        tone: 'warning',
        icon: CircleAlert,
        to: '/home',
        client: c.id,
        text: <><strong className="font-medium">{c.name}</strong> is {c.budget_pct > 110 ? 'overspending' : 'underspending'}: {Math.round(c.budget_pct)}% of budget for these dates</>,
      })
    }
  }
  return items.slice(0, 8)
}

function Metric({ value, change }) {
  return (
    <div className="leading-tight">
      <div className="text-ink">{value}</div>
      <Change change={change} className="text-xs" />
    </div>
  )
}

function Pacing({ pct }) {
  if (pct == null) return <span className="text-faint">—</span>
  const over = pct > 110
  const under = pct < 70
  return (
    <div className="inline-flex flex-col items-end gap-1 w-24">
      <span className={`text-[13px] ${over ? 'text-negative' : under ? 'text-warning' : 'text-ink'}`}>{Math.round(pct)}%</span>
      <span className="h-1 w-full rounded-full bg-subtle overflow-hidden">
        <span
          className={`block h-full rounded-full ${over ? 'bg-negative' : under ? 'bg-warning' : 'bg-accent'}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </span>
    </div>
  )
}

function Stat({ icon: Icon, label, value, tone }) {
  const color = { warning: 'text-warning', negative: 'text-negative' }[tone] ?? 'text-ink'
  return (
    <div className="bg-surface rounded-xl shadow-card p-4">
      <div className="flex items-center gap-2 text-[13px] text-muted">
        <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
        {label}
      </div>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${color}`}>{value}</p>
    </div>
  )
}

function AttentionItem({ tone, icon: Icon, to, onClick, children }) {
  const color = {
    negative: 'bg-negative-soft text-negative',
    warning: 'bg-warning-soft text-warning',
    muted: 'bg-subtle text-muted',
  }[tone]
  return (
    <li>
      <Link to={to} onClick={onClick} className="flex items-center gap-3 py-2.5 text-[13.5px] text-ink hover:text-accent">
        <span className={`h-7 w-7 shrink-0 rounded-md flex items-center justify-center ${color}`}>
          <Icon size={15} aria-hidden="true" />
        </span>
        <span className="min-w-0">{children}</span>
      </Link>
    </li>
  )
}
