import { useMemo } from 'react'
import DashboardHeader, { DownloadButton } from '../../components/DashboardHeader'
import InsightsState from '../../components/InsightsState'
import MetricCard from '../../components/MetricCard'
import ChartCard from '../../components/ChartCard'
import ApexChart from '../../components/Chart'
import { SERIES_COLORS } from '../../utils/chartColors'
import { useInsights } from '../../contexts/InsightsContext'
import usePdfExport from '../../hooks/usePdfExport'
import { engagementRate, sumField, topDays, weekdayAverages } from '../../utils/insights'
import { formatDateKey, formatNumber, formatPercent, safeFileName } from '../../utils/format'

export default function Analytics() {
  const { insights, selectedPage, platform, dateRange } = useInsights()
  const { ref, exporting, error: exportError, exportPdf } = usePdfExport()

  const handleDownload = () =>
    exportPdf(safeFileName('Analytics', selectedPage?.name, platform, dateRange.since, dateRange.until))

  return (
    <div>
      <DashboardHeader>
        {insights && (
          <DownloadButton onClick={handleDownload} busy={exporting} title="Download analytics as PDF" />
        )}
      </DashboardHeader>

      {exportError && <p className="m-5 mb-0 p-3 rounded bg-red-50 text-red-800 text-sm">{exportError}</p>}

      <InsightsState>
        <div className="p-2.5 mr-5" ref={ref}>
          {insights?.available.includes('engagement') ? (
            <AnalyticsContent insights={insights} />
          ) : (
            <p className="m-2.5 p-8 bg-white rounded-2xl shadow-sm text-center text-gray-600">
              Analytics are built from engagement data, which the backend does not report for this platform yet.
              Reach for this platform is on the Dashboard and Overview pages.
            </p>
          )}
        </div>
      </InsightsState>
    </div>
  )
}

function AnalyticsContent({ insights }) {
  const { totals, rows } = insights

  const view = useMemo(() => {
    const days = rows.length
    const weekdays = weekdayAverages(rows)
    const [bestDay] = topDays(rows, 'engagement', 1)
    return {
      avgReach: days ? sumField(rows, 'reach') / days : 0,
      avgEngagement: days ? sumField(rows, 'engagement') / days : 0,
      bestDay,
      categories: rows.map((row) => formatDateKey(row.date)),
      rates: rows.map((row) => Number(engagementRate(row.engagement, row.reach).toFixed(2))),
      weekdays,
      top: topDays(rows, 'engagement', 5),
    }
  }, [rows])

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-2.5">
        <MetricCard title="Avg. Daily Reach" value={formatNumber(view.avgReach)} icon="globe-outline" />
        <MetricCard title="Avg. Daily Engagement" value={formatNumber(view.avgEngagement)} icon="megaphone-outline" />
        <MetricCard
          title="Engagement Rate"
          value={formatPercent(engagementRate(totals.engagement, totals.reach))}
          icon="pulse-outline"
        />
        <MetricCard
          title="Best Day"
          value={view.bestDay ? formatDateKey(view.bestDay.date) : '—'}
          icon="trophy-outline"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 p-2.5">
        <ChartCard title="Engagement Rate Over Time" subtitle="Engagement as a share of reach, per day">
          <ApexChart
            type="line"
            categories={view.categories}
            series={[{ name: 'Engagement rate', data: view.rates, color: SERIES_COLORS.engagement }]}
            valueFormatter={formatPercent}
          />
        </ChartCard>
        <ChartCard title="Average by Weekday" subtitle="Mean daily reach and engagement">
          <ApexChart
            type="bar"
            categories={view.weekdays.map((d) => d.day)}
            series={[
              { name: 'Reach', data: view.weekdays.map((d) => Math.round(d.reach)), color: SERIES_COLORS.reach },
              {
                name: 'Engagement',
                data: view.weekdays.map((d) => Math.round(d.engagement)),
                color: SERIES_COLORS.engagement,
              },
            ]}
          />
        </ChartCard>
        <ChartCard title="Reach, Engagement and Views" subtitle="Per day" className="lg:col-span-2">
          <ApexChart
            type="line"
            categories={view.categories}
            series={['reach', 'engagement', 'views'].map((field) => ({
              name: field[0].toUpperCase() + field.slice(1),
              data: rows.map((row) => row[field]),
              color: SERIES_COLORS[field],
            }))}
          />
        </ChartCard>
      </div>

      <section className="bg-white rounded-2xl shadow-sm m-2.5 p-5">
        <h2 className="text-xl font-semibold mb-4">Top Days by Engagement</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="py-2 pr-4 font-medium">Date</th>
                <th className="py-2 pr-4 font-medium text-right">Engagement</th>
                <th className="py-2 pr-4 font-medium text-right">Reach</th>
                <th className="py-2 font-medium text-right">Engagement rate</th>
              </tr>
            </thead>
            <tbody>
              {view.top.map((row) => (
                <tr key={row.date} className="border-b last:border-0">
                  <td className="py-2 pr-4">{formatDateKey(row.date, true)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{formatNumber(row.engagement)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{formatNumber(row.reach)}</td>
                  <td className="py-2 text-right tabular-nums">
                    {formatPercent(engagementRate(row.engagement, row.reach))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
