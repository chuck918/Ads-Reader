import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CircleDollarSign,
  CircleCheck,
  Coins,
  Info,
  Receipt,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import DashboardHeader, { DownloadButton } from '../../components/DashboardHeader'
import InsightsState from '../../components/InsightsState'
import MetricCard from '../../components/MetricCard'
import ChartCard from '../../components/ChartCard'
import ApexChart from '../../components/Chart'
import { PageBody } from '../../components/TopBar'
import { Card, Change, Segmented } from '../../components/ui'
import { useInsights } from '../../contexts/InsightsContext'
import { useTheme } from '../../contexts/ThemeContext'
import usePdfExport from '../../hooks/usePdfExport'
import { platformColor } from '../../utils/chartColors'
import { buildHighlights } from '../../utils/highlights'
import { fillDays, ratio } from '../../utils/insights'
import {
  describeChange,
  formatCurrency,
  formatDateKey,
  formatDecimal,
  formatNumber,
  formatPercent,
  formatRatio,
  formatRoas,
  formatTimestamp,
  safeFileName,
} from '../../utils/format'

const DAILY_FIELDS = ['spend', 'impressions', 'clicks', 'conversions', 'conversion_value']

export default function Home() {
  const { insights, selectedClient, platformLabel, dateRange } = useInsights()
  const { ref, exporting, error: exportError, exportPdf } = usePdfExport()

  const handleDownload = () =>
    exportPdf(safeFileName('Dashboard', selectedClient?.name, platformLabel, dateRange.since, dateRange.until))

  return (
    <div>
      <DashboardHeader title="Dashboard">
        {insights && <DownloadButton onClick={handleDownload} busy={exporting} label="PDF" title="Download this dashboard as a PDF" />}
      </DashboardHeader>
      <PageBody>
        {exportError && <p className="mb-4 p-3 rounded-lg bg-negative-soft text-negative text-sm">{exportError}</p>}
        <InsightsState>
          <div ref={ref} className="space-y-4">
            <HomeContent />
          </div>
        </InsightsState>
      </PageBody>
    </div>
  )
}

function HomeContent() {
  const { insights, currency, dateRange } = useInsights()
  const { theme } = useTheme()
  const { totals, changes, platforms, campaigns } = insights
  const money = (value) => formatCurrency(value, currency)
  const [metric, setMetric] = useState('spend')

  const days = useMemo(() => {
    const rows = fillDays(insights.daily, dateRange.since, dateRange.until, DAILY_FIELDS)
    return rows.map((row) => ({
      ...row,
      cpa: ratio(row.spend, row.conversions),
      roas: ratio(row.conversion_value, row.spend),
    }))
  }, [insights.daily, dateRange.since, dateRange.until])

  const trend = (field) => days.map((d) => (d[field] == null ? 0 : Number(d[field].toFixed(2))))
  const highlights = useMemo(() => buildHighlights(insights, currency), [insights, currency])

  const METRICS = {
    spend: { label: 'Spend', format: money, data: trend('spend'), type: 'area' },
    conversions: { label: 'Conversions', format: formatDecimal, data: trend('conversions'), type: 'bar' },
    clicks: { label: 'Clicks', format: formatNumber, data: trend('clicks'), type: 'bar' },
    impressions: { label: 'Impressions', format: formatNumber, data: trend('impressions'), type: 'area' },
    // Days without conversions have no cost per conversion: leave a gap rather than a fake 0.
    cpa: {
      label: 'Cost per conversion',
      format: money,
      data: days.map((d) => (d.cpa == null ? null : Number(d.cpa.toFixed(2)))),
      type: 'line',
    },
  }
  const active = METRICS[metric]

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard icon={CircleDollarSign} title="Amount spent" value={money(totals.spend)} change={describeChange('spend', changes.spend)} trend={trend('spend')} />
        <MetricCard icon={CircleCheck} title="Conversions" value={formatDecimal(totals.conversions)} change={describeChange('conversions', changes.conversions)} trend={trend('conversions')} />
        <MetricCard
          icon={Target}
          title="Cost per conversion"
          value={formatRatio(totals.cpa, money)}
          change={describeChange('cpa', changes.cpa)}
          trend={days.map((d) => (d.cpa == null ? 0 : Number(d.cpa.toFixed(2))))}
        />
        <MetricCard
          icon={Coins}
          title="Return on ad spend"
          hint="Conversion value divided by spend"
          value={formatRoas(totals.roas)}
          change={describeChange('roas', changes.roas)}
          trend={days.map((d) => (d.roas == null ? 0 : Number(d.roas.toFixed(2))))}
        />
      </div>

      <Card padded={false} className="overflow-hidden">
        {/* The 1px gaps over a line-colored background draw the dividers. */}
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-px bg-line">
          {[
            ['Impressions', formatNumber(totals.impressions), 'impressions'],
            ['Clicks', formatNumber(totals.clicks), 'clicks'],
            ['Click-through rate', formatRatio(totals.ctr, formatPercent), 'ctr'],
            ['Cost per click', formatRatio(totals.cpc, money), 'cpc'],
          ].map(([label, value, key]) => (
            <div key={key} className="px-5 py-3.5 bg-surface">
              <dt className="text-[13px] text-muted">{label}</dt>
              <dd className="mt-0.5 flex items-baseline gap-2">
                <span className="text-lg font-semibold tabular-nums text-ink">{value}</span>
                <Change change={describeChange(key, changes[key])} className="text-xs" />
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <ChartCard
          className="xl:col-span-2"
          title="Over time"
          subtitle={`${formatDateKey(dateRange.since, true)} – ${formatDateKey(dateRange.until, true)} · Last synced ${formatTimestamp(insights.last_synced_at)}`}
          action={
            <Segmented
              label="Metric"
              value={metric}
              onChange={setMetric}
              options={Object.entries(METRICS).map(([value, m]) => ({ value, label: m.label === 'Cost per conversion' ? 'CPA' : m.label }))}
            />
          }
          height="h-80"
        >
          <ApexChart
            type={active.type}
            categories={days.map((d) => formatDateKey(d.date))}
            series={[{ name: active.label, data: active.data }]}
            valueFormatter={active.format}
          />
        </ChartCard>

        <Card title="What stands out" description="Picked out automatically from this period's numbers">
          {highlights.length === 0 ? (
            <p className="text-sm text-muted">Nothing unusual in this period.</p>
          ) : (
            <ul className="space-y-3">
              {highlights.map((h, i) => {
                const { Icon, color } = {
                  good: { Icon: TrendingUp, color: 'text-positive bg-positive-soft' },
                  bad: { Icon: TrendingDown, color: 'text-negative bg-negative-soft' },
                  info: { Icon: Info, color: 'text-info bg-info-soft' },
                }[h.tone]
                return (
                  <li key={i} className="flex gap-3 text-[13.5px] leading-relaxed text-ink">
                    <span className={`h-6 w-6 shrink-0 rounded-md flex items-center justify-center ${color}`}>
                      <Icon size={14} aria-hidden="true" />
                    </span>
                    {h.text}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card title="Spend by platform" description={platforms.length > 1 ? 'Share of the period’s spend' : undefined}>
          <ul className="space-y-4">
            {platforms.map((p) => {
              const share = ratio(p.kpis.spend, totals.spend, 100) ?? 0
              return (
                <li key={p.platform}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="flex items-center gap-2 text-ink font-medium truncate">
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ background: platformColor(theme, p.platform) }} aria-hidden="true" />
                      {p.label}
                    </span>
                    <span className="tabular-nums text-ink">{money(p.kpis.spend)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-subtle overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${share}%`, background: platformColor(theme, p.platform) }} />
                  </div>
                  <p className="mt-1 text-xs text-muted tabular-nums">
                    {formatPercent(share)} of spend · {formatDecimal(p.kpis.conversions)} conversions · {formatRatio(p.kpis.cpa, money)} each
                  </p>
                </li>
              )
            })}
          </ul>
        </Card>

        <Card
          className="xl:col-span-2"
          padded={false}
          title="Top campaigns"
          description="By spend in this period"
          actions={
            <Link to="/analytics" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
              All campaigns <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-line text-xs text-muted">
                  <th className="py-2 pl-5 pr-3 text-left font-medium">Campaign</th>
                  <th className="py-2 px-3 text-right font-medium">Spend</th>
                  <th className="py-2 px-3 text-right font-medium">Conversions</th>
                  <th className="py-2 pl-3 pr-5 text-right font-medium">Cost per conversion</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.slice(0, 6).map((c) => (
                  <tr key={`${c.platform}-${c.campaign_id}`} className="border-b border-line last:border-0">
                    <td className="py-2.5 pl-5 pr-3">
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ background: platformColor(theme, c.platform) }} title={c.platform_label} />
                        <span className="truncate max-w-[280px] text-ink">{c.name || c.campaign_id}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{money(c.kpis.spend)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatDecimal(c.kpis.conversions)}</td>
                    <td className="py-2.5 pl-3 pr-5 text-right tabular-nums">{formatRatio(c.kpis.cpa, money)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-xs text-muted flex items-center gap-1.5 border-t border-line">
            <Receipt size={13} aria-hidden="true" />
            Conversion value {money(totals.conversion_value)} · {insights.campaign_count} campaigns active
          </p>
        </Card>
      </div>
    </>
  )
}
