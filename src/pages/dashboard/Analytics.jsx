import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import DashboardHeader, { DownloadButton } from '../../components/DashboardHeader'
import InsightsState from '../../components/InsightsState'
import ChartCard from '../../components/ChartCard'
import ApexChart from '../../components/Chart'
import { PageBody } from '../../components/TopBar'
import { Card, DataTable, Segmented } from '../../components/ui'
import { useInsights } from '../../contexts/InsightsContext'
import { useTheme } from '../../contexts/ThemeContext'
import usePdfExport from '../../hooks/usePdfExport'
import useSort from '../../hooks/useSort'
import { platformColor } from '../../utils/chartColors'
import { ratio, weekdayAverages } from '../../utils/insights'
import {
  formatCurrency,
  formatDateKey,
  formatDecimal,
  formatNumber,
  formatPercent,
  formatRatio,
  formatRoas,
  safeFileName,
} from '../../utils/format'

export default function Analytics() {
  const { insights, selectedClient, platformLabel, dateRange } = useInsights()
  const { ref, exporting, error: exportError, exportPdf } = usePdfExport()

  const handleDownload = () =>
    exportPdf(safeFileName('Campaigns', selectedClient?.name, platformLabel, dateRange.since, dateRange.until))

  return (
    <div>
      <DashboardHeader title="Campaigns & trends">
        {insights && <DownloadButton onClick={handleDownload} busy={exporting} label="PDF" title="Download this page as a PDF" />}
      </DashboardHeader>
      <PageBody>
        {exportError && <p className="mb-4 p-3 rounded-lg bg-negative-soft text-negative text-sm">{exportError}</p>}
        <InsightsState>
          <div ref={ref} className="space-y-4">
            <AnalyticsContent />
          </div>
        </InsightsState>
      </PageBody>
    </div>
  )
}

// Reads a campaign or platform's sortable value.
const kpiValue = (row, key) => (key === 'name' ? row.name ?? row.label ?? '' : row.kpis[key])

function AnalyticsContent() {
  const { insights, currency } = useInsights()
  const { theme } = useTheme()
  const { daily, platforms, campaigns, campaign_count: campaignCount, totals } = insights
  const money = (value) => formatCurrency(value, currency)

  const [query, setQuery] = useState('')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [weekdayMetric, setWeekdayMetric] = useState('conversions')

  const filtered = useMemo(
    () =>
      campaigns.filter(
        (c) =>
          (platformFilter === 'all' || c.platform === platformFilter) &&
          (!query || (c.name ?? c.campaign_id).toLowerCase().includes(query.toLowerCase())),
      ),
    [campaigns, platformFilter, query],
  )
  const { sorted, sort, onSort } = useSort(filtered, { key: 'spend', dir: 'desc' }, kpiValue)
  const platformSort = useSort(platforms, { key: 'spend', dir: 'desc' }, kpiValue)

  const view = useMemo(
    () => ({
      categories: daily.map((row) => formatDateKey(row.date)),
      ctr: daily.map((row) => Number((ratio(row.clicks, row.impressions, 100) ?? 0).toFixed(2))),
      cpa: daily.map((row) => (row.cpa == null ? null : Number(row.cpa.toFixed(2)))),
      weekdays: weekdayAverages(daily, ['conversions', 'clicks', 'spend']),
    }),
    [daily],
  )

  const dot = (platform) => (
    <span className="h-2 w-2 rounded-full shrink-0" style={{ background: platformColor(theme, platform) }} aria-hidden="true" />
  )

  const campaignColumns = [
    {
      key: 'name',
      label: 'Campaign',
      sortable: true,
      render: (c) => (
        <span className="flex items-center gap-2 min-w-0">
          {dot(c.platform)}
          <span className="truncate max-w-[320px] text-ink" title={c.name}>{c.name || c.campaign_id}</span>
        </span>
      ),
    },
    { key: 'spend', label: 'Spend', align: 'right', sortable: true, render: (c) => money(c.kpis.spend) },
    { key: 'impressions', label: 'Impr.', align: 'right', sortable: true, render: (c) => formatNumber(c.kpis.impressions) },
    { key: 'clicks', label: 'Clicks', align: 'right', sortable: true, render: (c) => formatNumber(c.kpis.clicks) },
    { key: 'ctr', label: 'CTR', align: 'right', sortable: true, render: (c) => formatRatio(c.kpis.ctr, formatPercent) },
    { key: 'conversions', label: 'Conv.', align: 'right', sortable: true, render: (c) => formatDecimal(c.kpis.conversions) },
    {
      key: 'cpa',
      label: 'Cost / conv.',
      align: 'right',
      sortable: true,
      render: (c) => {
        const flag = c.kpis.conversions === 0 && c.kpis.spend > 0
        return <span className={flag ? 'text-negative' : ''}>{flag ? 'No conv.' : formatRatio(c.kpis.cpa, money)}</span>
      },
    },
    { key: 'roas', label: 'ROAS', align: 'right', sortable: true, render: (c) => formatRoas(c.kpis.roas) },
  ]

  const platformColumns = [
    { key: 'name', label: 'Platform', sortable: true, render: (p) => <span className="flex items-center gap-2 text-ink">{dot(p.platform)}{p.label}</span> },
    { key: 'spend', label: 'Spend', align: 'right', sortable: true, render: (p) => money(p.kpis.spend) },
    { key: 'share', label: 'Share', align: 'right', render: (p) => formatRatio(ratio(p.kpis.spend, totals.spend, 100), formatPercent) },
    { key: 'clicks', label: 'Clicks', align: 'right', sortable: true, render: (p) => formatNumber(p.kpis.clicks) },
    { key: 'ctr', label: 'CTR', align: 'right', sortable: true, render: (p) => formatRatio(p.kpis.ctr, formatPercent) },
    { key: 'conversions', label: 'Conv.', align: 'right', sortable: true, render: (p) => formatDecimal(p.kpis.conversions) },
    { key: 'cpa', label: 'Cost / conv.', align: 'right', sortable: true, render: (p) => formatRatio(p.kpis.cpa, money) },
    { key: 'roas', label: 'ROAS', align: 'right', sortable: true, render: (p) => formatRoas(p.kpis.roas) },
  ]

  const WEEKDAY = {
    conversions: { label: 'Conversions', format: formatDecimal, digits: 1 },
    clicks: { label: 'Clicks', format: formatNumber, digits: 0 },
    spend: { label: 'Spend', format: money, digits: 2 },
  }

  return (
    <>
      {platforms.length > 1 && (
        <Card padded={false} title="Platforms compared">
          <DataTable columns={platformColumns} rows={platformSort.sorted} rowKey={(p) => p.platform} sort={platformSort.sort} onSort={platformSort.onSort} />
        </Card>
      )}

      <Card
        padded={false}
        title="Campaigns"
        description={campaignCount > campaigns.length ? `The ${campaigns.length} biggest of ${campaignCount} campaigns by spend` : `${campaignCount} campaigns`}
        actions={
          <>
            {platforms.length > 1 && (
              <Segmented
                label="Platform"
                value={platformFilter}
                onChange={setPlatformFilter}
                options={[{ value: 'all', label: 'All' }, ...platforms.map((p) => ({ value: p.platform, label: p.label.replace(/ \(.*\)$/, '') }))]}
              />
            )}
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search campaigns"
                aria-label="Search campaigns"
                className="h-8 w-48 pl-8 pr-2.5 rounded-lg border border-line bg-surface text-[13px] text-ink placeholder:text-faint focus:outline-none focus:border-accent"
              />
            </div>
          </>
        }
      >
        <DataTable
          columns={campaignColumns}
          rows={sorted}
          rowKey={(c) => `${c.platform}-${c.campaign_id}`}
          sort={sort}
          onSort={onSort}
          empty="No campaigns match."
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Cost per conversion" subtitle="Per day. Gaps are days without conversions.">
          <ApexChart type="line" categories={view.categories} series={[{ name: 'Cost per conversion', data: view.cpa }]} valueFormatter={money} />
        </ChartCard>
        <ChartCard title="Click-through rate" subtitle="Clicks as a share of impressions, per day">
          <ApexChart type="line" categories={view.categories} series={[{ name: 'CTR', data: view.ctr }]} valueFormatter={formatPercent} />
        </ChartCard>
      </div>

      <ChartCard
        title="By day of the week"
        subtitle="Average per day: useful for scheduling ads and budgets"
        action={
          <Segmented
            label="Metric"
            value={weekdayMetric}
            onChange={setWeekdayMetric}
            options={Object.entries(WEEKDAY).map(([value, m]) => ({ value, label: m.label }))}
          />
        }
        height="h-64"
      >
        <ApexChart
          type="bar"
          categories={view.weekdays.map((d) => d.day)}
          series={[
            {
              name: WEEKDAY[weekdayMetric].label,
              data: view.weekdays.map((d) => Number(d[weekdayMetric].toFixed(WEEKDAY[weekdayMetric].digits))),
            },
          ]}
          valueFormatter={WEEKDAY[weekdayMetric].format}
        />
      </ChartCard>
    </>
  )
}
