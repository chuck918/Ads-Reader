import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FilePlus2, FileText } from 'lucide-react'
import TopBar, { PageBody } from '../../components/TopBar'
import { Alert, Badge, Button, Card, DataTable, EmptyState, Field, inputClass, Select, Skeleton, STATUS_TONES } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useInsights } from '../../contexts/InsightsContext'
import { generateReport, listReports, SOURCE_LABELS, STATUS_LABELS } from '../../services/reports'
import { previousMonthKey, toDateKey } from '../../utils/insights'
import { errorMessage, formatMonth, formatTimestamp } from '../../utils/format'

export default function Reports() {
  const { isStaff } = useAuth()
  const { clients } = useInsights()
  const navigate = useNavigate()
  const [filters, setFilters] = useState({ clientId: '', status: '' })
  const [reports, setReports] = useState(null)
  const [error, setError] = useState(null)
  const [showGenerate, setShowGenerate] = useState(false)

  useEffect(() => {
    let cancelled = false
    setError(null)
    listReports({ clientId: filters.clientId || undefined, status: filters.status || undefined })
      .then((result) => !cancelled && setReports(result))
      .catch((err) => !cancelled && setError(errorMessage(err, 'Could not load reports')))
    return () => {
      cancelled = true
    }
  }, [filters])

  const clientName = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c.name])), [clients])
  const setFilter = (field) => (event) => setFilters((prev) => ({ ...prev, [field]: event.target.value }))

  const columns = [
    { key: 'period', label: 'Month', render: (r) => <span className="font-medium text-ink">{formatMonth(r.period)}</span> },
    { key: 'client', label: 'Client', render: (r) => clientName[r.client_id] ?? `Client ${r.client_id}` },
    { key: 'status', label: 'Status', render: (r) => <Badge tone={STATUS_TONES[r.status]} dot>{STATUS_LABELS[r.status]}</Badge> },
    ...(isStaff ? [{ key: 'source', label: 'Write-up', render: (r) => <span className="text-muted">{SOURCE_LABELS[r.narrative_source] ?? r.narrative_source}</span> }] : []),
    {
      key: 'updated',
      label: 'Last change',
      align: 'right',
      render: (r) => <span className="text-muted whitespace-nowrap">{formatTimestamp(r.sent_at ?? r.approved_at ?? r.generated_at)}</span>,
    },
  ]

  return (
    <div>
      <TopBar title="Monthly reports" subtitle={isStaff ? 'Review drafts, then approve, share or email them' : 'Your monthly advertising reports'}>
        {isStaff && (
          <Button icon={FilePlus2} onClick={() => setShowGenerate((v) => !v)}>
            New report
          </Button>
        )}
      </TopBar>
      <PageBody className="space-y-4" width="max-w-6xl">
        {isStaff && showGenerate && <GenerateReport clients={clients} onCancel={() => setShowGenerate(false)} />}

        <Card
          padded={false}
          title="Reports"
          actions={
            <>
              {clients.length > 1 && (
                <Select aria-label="Client" value={filters.clientId} onChange={setFilter('clientId')} className="h-8 w-auto text-[13px]">
                  <option value="">All clients</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              )}
              {isStaff && (
                <Select aria-label="Status" value={filters.status} onChange={setFilter('status')} className="h-8 w-auto text-[13px]">
                  <option value="">Any status</option>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </Select>
              )}
            </>
          }
        >
          {error && <Alert status={{ type: 'error', text: error }} className="mx-5 mb-5" />}
          {!reports && !error && (
            <div className="px-5 pb-5 space-y-3">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          )}
          {reports?.length === 0 && (
            <EmptyState
              icon={FileText}
              title="No reports yet"
              action={isStaff && <Button icon={FilePlus2} onClick={() => setShowGenerate(true)}>New report</Button>}
            >
              {isStaff
                ? 'Drafts are created automatically at the start of each month, or you can make one now.'
                : 'Your reports will appear here once your account manager approves them.'}
            </EmptyState>
          )}
          {reports?.length > 0 && (
            <DataTable columns={columns} rows={reports} rowKey={(r) => r.id} onRowClick={(r) => navigate(`/reports/${r.id}`)} />
          )}
        </Card>
      </PageBody>
    </div>
  )
}

function GenerateReport({ clients, onCancel }) {
  const navigate = useNavigate()
  const [clientId, setClientId] = useState(clients.length === 1 ? String(clients[0].id) : '')
  const [period, setPeriod] = useState(previousMonthKey)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setStatus({ type: 'info', text: 'Building the report and writing the summary. This can take a minute...' })
    try {
      const report = await generateReport(Number(clientId), period)
      navigate(`/reports/${report.id}`)
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'The report could not be generated.') })
      setBusy(false)
    }
  }

  return (
    <Card
      title="New report"
      description="Drafts are created automatically each month. Make one here to get it sooner, or to refresh a draft after re-syncing."
    >
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <Field label="Client" htmlFor="gen-client" className="min-w-[240px] flex-1 sm:flex-none">
          <Select id="gen-client" required value={clientId} onChange={(e) => setClientId(e.target.value)} disabled={busy}>
            <option value="" disabled>Choose a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Month" htmlFor="gen-period">
          <input
            id="gen-period"
            type="month"
            required
            max={toDateKey(new Date()).slice(0, 7)}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            disabled={busy}
            className={inputClass}
          />
        </Field>
        <Button type="submit" busy={busy}>{busy ? 'Generating...' : 'Generate draft'}</Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
      </form>
      <p className="mt-3 text-xs text-muted">Sync the client's ad accounts first so the numbers are complete.</p>
      <Alert status={status} className="mt-4" />
    </Card>
  )
}
