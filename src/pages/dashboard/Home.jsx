import { useMemo } from 'react'
import DashboardHeader, { DownloadButton } from '../../components/DashboardHeader'
import InsightsState from '../../components/InsightsState'
import MetricCard from '../../components/MetricCard'
import ChartCard, { ChartEmpty } from '../../components/ChartCard'
import ApexChart from '../../components/Chart'
import { SERIES_COLORS } from '../../utils/chartColors'
import { useInsights } from '../../contexts/InsightsContext'
import usePdfExport from '../../hooks/usePdfExport'
import { formatCurrency, formatDateKey, formatNumber, safeFileName } from '../../utils/format'

const NOT_AVAILABLE = 'The backend does not report this metric for the selected platform yet.'

export default function Home() {
  const { insights, selectedPage, platform, dateRange } = useInsights()
  const { ref, exporting, error: exportError, exportPdf } = usePdfExport()

  const handleDownload = () =>
    exportPdf(safeFileName('Dashboard', selectedPage?.name, platform, dateRange.since, dateRange.until))

  return (
    <div>
      <DashboardHeader>
        {insights && (
          <DownloadButton onClick={handleDownload} busy={exporting} title="Download dashboard as PDF" />
        )}
      </DashboardHeader>

      {exportError && <p className="m-5 mb-0 p-3 rounded bg-red-50 text-red-800 text-sm">{exportError}</p>}

      <InsightsState>
        <div className="p-2.5 mr-5" ref={ref}>
          <HomeContent insights={insights} />
        </div>
      </InsightsState>
    </div>
  )
}

function HomeContent({ insights }) {
  const { totals, rows, available } = insights
  const has = (field) => available.includes(field)

  const { categories, series } = useMemo(() => {
    const pick = (field) => rows.map((row) => row[field])
    return {
      categories: rows.map((row) => formatDateKey(row.date)),
      series: {
        reach: { name: 'Reach', data: pick('reach'), color: SERIES_COLORS.reach },
        engagement: { name: 'Engagement', data: pick('engagement'), color: SERIES_COLORS.engagement },
        views: { name: 'Views', data: pick('views'), color: SERIES_COLORS.views },
        spend: { name: 'Spend', data: pick('spend'), color: SERIES_COLORS.spend },
      },
    }
  }, [rows])

  const hasSpend = has('spend') && (totals.spend > 0 || rows.some((row) => row.spend > 0))
  const unavailable = <ChartEmpty message={NOT_AVAILABLE} />
  const card = (field, title, icon, format = formatNumber) => (
    <MetricCard title={title} value={has(field) ? format(totals[field]) : '—'} icon={icon} />
  )

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-2.5">
        {card('views', 'Total Views', 'eye-outline')}
        {card('reach', 'Total Reach', 'globe-outline')}
        {card('engagement', 'Total Engagement', 'megaphone-outline')}
        {card('spend', 'Total Spend', 'cash-outline', formatCurrency)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 p-2.5">
        <ChartCard title={has('engagement') ? 'Reach vs Engagement' : 'Reach'} subtitle="Per day" className="lg:col-span-2">
          <ApexChart
            type="bar"
            categories={categories}
            series={has('engagement') ? [series.reach, series.engagement] : [series.reach]}
          />
        </ChartCard>
        <ChartCard title="Reach Over Time">
          <ApexChart type="line" categories={categories} series={[series.reach]} />
        </ChartCard>
        <ChartCard title="Engagement Over Time">
          {has('engagement') ? (
            <ApexChart type="area" categories={categories} series={[series.engagement]} />
          ) : (
            unavailable
          )}
        </ChartCard>
        <ChartCard title="Views Over Time">
          {has('views') ? <ApexChart type="area" categories={categories} series={[series.views]} /> : unavailable}
        </ChartCard>
        <ChartCard title="Spend Over Time">
          {!has('spend') ? (
            unavailable
          ) : hasSpend ? (
            <ApexChart type="line" categories={categories} series={[series.spend]} valueFormatter={formatCurrency} />
          ) : (
            <ChartEmpty message="No ad spend was reported for this page in this period." />
          )}
        </ChartCard>
      </div>
    </>
  )
}
