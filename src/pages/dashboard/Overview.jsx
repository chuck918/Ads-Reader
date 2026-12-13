import { useMemo, useState } from 'react'
import DashboardHeader, { DownloadButton } from '../../components/DashboardHeader'
import InsightsState from '../../components/InsightsState'
import { PageBody } from '../../components/TopBar'
import { Card, DataTable } from '../../components/ui'
import { useInsights } from '../../contexts/InsightsContext'
import useSort from '../../hooks/useSort'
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

export default function Overview() {
  const { insights, selectedClient, platformLabel, dateRange, currency } = useInsights()
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(null)
  const money = (v) => formatCurrency(v, currency)

  const columns = useMemo(
    () => [
      { key: 'date', label: 'Date', sortable: true, render: (r) => <span className="whitespace-nowrap text-ink">{formatDateKey(r.date, true)}</span>, export: (r) => r.date },
      { key: 'spend', label: 'Spend', align: 'right', sortable: true, render: (r) => money(r.spend) },
      { key: 'impressions', label: 'Impressions', align: 'right', sortable: true, render: (r) => formatNumber(r.impressions) },
      { key: 'clicks', label: 'Clicks', align: 'right', sortable: true, render: (r) => formatNumber(r.clicks) },
      { key: 'ctr', label: 'CTR', align: 'right', sortable: true, render: (r) => formatRatio(r.ctr, formatPercent) },
      { key: 'cpc', label: 'CPC', align: 'right', sortable: true, render: (r) => formatRatio(r.cpc, money) },
      { key: 'conversions', label: 'Conversions', align: 'right', sortable: true, render: (r) => formatDecimal(r.conversions) },
      { key: 'cpa', label: 'Cost / conv.', align: 'right', sortable: true, render: (r) => formatRatio(r.cpa, money) },
      { key: 'conversion_value', label: 'Conv. value', align: 'right', sortable: true, render: (r) => money(r.conversion_value) },
      { key: 'roas', label: 'ROAS', align: 'right', sortable: true, render: (r) => formatRoas(r.roas) },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currency],
  )

  const { sorted, sort, onSort } = useSort(insights?.daily ?? [], { key: 'date', dir: 'desc' })

  const handleDownload = async () => {
    if (!insights) return
    setExporting(true)
    setExportError(null)
    try {
      const XLSX = await import('xlsx')
      const sheetRows = insights.daily.map((row) =>
        Object.fromEntries(columns.map((c) => [c.label, c.export ? c.export(row) : row[c.key] ?? null])),
      )
      const worksheet = XLSX.utils.json_to_sheet(sheetRows)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Daily')
      const fileName = safeFileName('Daily', selectedClient?.name, platformLabel, dateRange.since, dateRange.until)
      XLSX.writeFile(workbook, `${fileName}.xlsx`)
    } catch {
      setExportError('The spreadsheet could not be created. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const t = insights?.totals
  const footer = t && {
    date: 'Total',
    spend: money(t.spend),
    impressions: formatNumber(t.impressions),
    clicks: formatNumber(t.clicks),
    ctr: formatRatio(t.ctr, formatPercent),
    cpc: formatRatio(t.cpc, money),
    conversions: formatDecimal(t.conversions),
    cpa: formatRatio(t.cpa, money),
    conversion_value: money(t.conversion_value),
    roas: formatRoas(t.roas),
  }

  return (
    <div>
      <DashboardHeader title="Daily breakdown">
        {insights && <DownloadButton onClick={handleDownload} busy={exporting} label="Excel" title="Download as an Excel file" />}
      </DashboardHeader>
      <PageBody>
        {exportError && <p className="mb-4 p-3 rounded-lg bg-negative-soft text-negative text-sm">{exportError}</p>}
        <InsightsState>
          <Card padded={false} title="Day by day" description="Days without any ad activity are left out. Click a column to sort.">
            <DataTable columns={columns} rows={sorted} rowKey={(r) => r.date} sort={sort} onSort={onSort} footer={footer} dense />
          </Card>
        </InsightsState>
      </PageBody>
    </div>
  )
}
