import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { FileSpreadsheet, FileText, LinkIcon, Presentation } from 'lucide-react'
import LoadingIndicator from '../../components/LoadingIndicator'
import ReportView from '../../components/ReportView'
import { Alert, Button, EmptyState } from '../../components/ui'
import { downloadSharedReport, getSharedReport, REPORT_FORMATS } from '../../services/reports'
import { errorMessage } from '../../utils/format'

const FORMAT_ICONS = { pdf: FileText, pptx: Presentation, xlsx: FileSpreadsheet }

// The public page behind a report's share link: no sign-in needed.
export default function SharedReport() {
  const { token } = useParams()
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)
  const [downloading, setDownloading] = useState(null)
  const [downloadError, setDownloadError] = useState(null)

  useEffect(() => {
    let cancelled = false
    getSharedReport(token)
      .then((result) => !cancelled && setReport(result))
      .catch((err) => !cancelled && setError(errorMessage(err, 'This report could not be loaded.')))
    return () => {
      cancelled = true
    }
  }, [token])

  useEffect(() => {
    if (report) document.title = `${report.summary.client?.name} · ${report.summary.period_label}`
  }, [report])

  const download = async (format) => {
    setDownloading(format)
    setDownloadError(null)
    try {
      await downloadSharedReport(token, format)
    } catch (err) {
      setDownloadError(errorMessage(err, 'The file could not be downloaded.'))
    } finally {
      setDownloading(null)
    }
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-5">
        <div className="bg-surface rounded-xl shadow-card max-w-md w-full">
          <EmptyState icon={LinkIcon} title="Report unavailable">
            <p>{error}</p>
            <p className="mt-1">Ask your account manager for a new link.</p>
          </EmptyState>
        </div>
      </div>
    )
  }
  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingIndicator message="Loading report..." />
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-ink truncate">{report.agency_name}</p>
          <div className="flex gap-1.5">
            {REPORT_FORMATS.map((format) => (
              <Button
                key={format.value}
                variant="secondary"
                size="sm"
                icon={FORMAT_ICONS[format.value]}
                busy={downloading === format.value}
                onClick={() => download(format.value)}
              >
                <span className="hidden sm:inline">{format.label}</span>
                <span className="sm:hidden">{format.value.toUpperCase()}</span>
              </Button>
            ))}
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-5 md:py-8 space-y-4">
        <Alert status={downloadError && { type: 'error', text: downloadError }} />
        <ReportView summary={report.summary} narrative={report.narrative} brandColor={report.brand_color} />
        <p className="text-center text-xs text-faint py-4">Prepared by {report.agency_name}</p>
      </main>
    </div>
  )
}
