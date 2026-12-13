import { useState } from 'react'
import DashboardHeader, { DownloadButton } from '../../components/DashboardHeader'
import InsightsState from '../../components/InsightsState'
import { useInsights } from '../../contexts/InsightsContext'
import { formatCurrency, formatDateKey, formatNumber, safeFileName } from '../../utils/format'

const COLUMNS = [
  { field: 'reach', label: 'Reach', format: formatNumber },
  { field: 'engagement', label: 'Engagement', format: formatNumber },
  { field: 'views', label: 'Views', format: formatNumber },
  { field: 'spend', label: 'Spend', format: formatCurrency },
]

export default function Overview() {
  const { insights, selectedPage, platform, dateRange } = useInsights()
  // Only the metrics the selected platform reports.
  const columns = COLUMNS.filter(({ field }) => insights?.available.includes(field) ?? true)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(null)

  const handleDownload = async () => {
    if (!insights) return
    setExporting(true)
    setExportError(null)
    try {
      const XLSX = await import('xlsx')
      const sheetRows = insights.rows.map((row) => ({
        Date: row.date,
        ...Object.fromEntries(columns.map(({ field, label }) => [label, row[field]])),
      }))
      const worksheet = XLSX.utils.json_to_sheet(sheetRows)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Overview')
      const fileName = safeFileName('Overview', selectedPage?.name, platform, dateRange.since, dateRange.until)
      XLSX.writeFile(workbook, `${fileName}.xlsx`)
    } catch {
      setExportError('The spreadsheet could not be created. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <DashboardHeader>
        {insights && (
          <DownloadButton onClick={handleDownload} busy={exporting} label="Download Table" title="Download table as Excel" />
        )}
      </DashboardHeader>

      {exportError && <p className="m-5 mb-0 p-3 rounded bg-red-50 text-red-800 text-sm">{exportError}</p>}

      <InsightsState>
        <div className="p-5">
          <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <Th>Date</Th>
                  {columns.map(({ field, label }) => (
                    <Th key={field} numeric>{label}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {insights?.rows.map((row) => (
                  <tr key={row.date} className="even:bg-gray-50">
                    <td className="p-3 border border-gray-300">{formatDateKey(row.date, true)}</td>
                    {columns.map(({ field, format }) => (
                      <td key={field} className="p-3 border border-gray-300 text-right tabular-nums">
                        {format(row[field])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold bg-gray-100">
                  <td className="p-3 border border-gray-300">Period total</td>
                  {columns.map(({ field, format }) => (
                    <td key={field} className="p-3 border border-gray-300 text-right tabular-nums">
                      {format(insights?.totals[field] ?? 0)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </InsightsState>
    </div>
  )
}

function Th({ children, numeric }) {
  return (
    <th className={`p-3 border border-gray-300 bg-[#273c75] text-white ${numeric ? 'text-right' : 'text-left'}`}>
      {children}
    </th>
  )
}
