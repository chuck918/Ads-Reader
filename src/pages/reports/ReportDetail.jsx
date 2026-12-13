import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CircleCheck,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Link2,
  Link2Off,
  Pencil,
  Presentation,
  RefreshCw,
  Send,
  Undo2,
} from 'lucide-react'
import TopBar, { PageBody } from '../../components/TopBar'
import LoadingIndicator from '../../components/LoadingIndicator'
import ReportView from '../../components/ReportView'
import NarrativeEditor from '../../components/NarrativeEditor'
import { Alert, Badge, Button, Card, Field, inputClass, STATUS_TONES, textareaClass } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import {
  approveReport,
  downloadReport,
  getReport,
  regenerateReport,
  reopenReport,
  REPORT_FORMATS,
  sendReport,
  SEVERITY,
  shareReport,
  SOURCE_LABELS,
  STATUS_LABELS,
  unshareReport,
  updateNarrative,
} from '../../services/reports'
import { errorMessage, formatMonth, formatTimestamp } from '../../utils/format'

const FORMAT_ICONS = { pdf: FileText, pptx: Presentation, xlsx: FileSpreadsheet }

export default function ReportDetail() {
  const { reportId } = useParams()
  const { isStaff } = useAuth()
  const [report, setReport] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(null) // name of the running action
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    let cancelled = false
    setReport(null)
    setLoadError(null)
    getReport(reportId)
      .then((result) => !cancelled && setReport(result))
      .catch((err) => !cancelled && setLoadError(errorMessage(err, 'Could not load this report')))
    return () => {
      cancelled = true
    }
  }, [reportId])

  // Runs an action that returns the updated report, with one message for success or failure.
  const run = useCallback(async (name, action, success) => {
    setBusy(name)
    setStatus(null)
    try {
      const updated = await action()
      if (updated) setReport(updated)
      if (success) setStatus({ type: 'success', text: success })
      return true
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'That did not work. Please try again.') })
      return false
    } finally {
      setBusy(null)
    }
  }, [])

  if (loadError || !report) {
    return (
      <div>
        <TopBar title="Report" />
        <PageBody width="max-w-6xl">
          <BackLink />
          {loadError ? <Alert status={{ type: 'error', text: loadError }} className="mt-4" /> : <LoadingIndicator message="Loading report..." />}
        </PageBody>
      </div>
    )
  }

  const summary = report.data
  const isDraft = report.status === 'draft'
  const downloads = REPORT_FORMATS.map((format) => (
    <Button
      key={format.value}
      variant="secondary"
      size="sm"
      icon={FORMAT_ICONS[format.value]}
      busy={busy === `download-${format.value}`}
      onClick={() => run(`download-${format.value}`, () => downloadReport(report.id, format.value))}
    >
      {format.label}
    </Button>
  ))

  return (
    <div>
      <TopBar title={`${summary.client?.name ?? 'Report'}`} subtitle={`${formatMonth(report.period)} report`}>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-muted mr-1">
          <Download size={14} aria-hidden="true" /> Download
        </span>
        {downloads}
      </TopBar>
      <PageBody width="max-w-[1280px]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <BackLink />
        </div>

        <div className={`grid gap-5 ${isStaff ? 'xl:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
          <div className="min-w-0 space-y-4 order-2 xl:order-1">
            {editing && isDraft ? (
              <NarrativeEditor
                initial={report.narrative}
                saving={busy === 'save'}
                onCancel={() => setEditing(false)}
                onSave={async (narrative) => {
                  const saved = await run('save', () => updateNarrative(report.id, narrative), 'Your changes to the write-up were saved.')
                  if (saved) setEditing(false)
                }}
              />
            ) : (
              <ReportView summary={summary} narrative={report.narrative} />
            )}
          </div>

          {isStaff && (
            <aside className="space-y-4 order-1 xl:order-2 xl:sticky xl:top-20 xl:self-start">
              <Card>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={STATUS_TONES[report.status]} dot>{STATUS_LABELS[report.status]}</Badge>
                  <span className="text-xs text-muted">{SOURCE_LABELS[report.narrative_source] ?? report.narrative_source}</span>
                </div>
                <dl className="mt-4 space-y-1.5 text-[13px]">
                  <Row label="Numbers from">{formatTimestamp(report.generated_at)}</Row>
                  {report.approved_at && <Row label="Approved">{formatTimestamp(report.approved_at)}</Row>}
                  {report.sent_at && <Row label="Emailed">{formatTimestamp(report.sent_at)}</Row>}
                </dl>
                <Alert status={status} className="mt-4" />
                <div className="mt-4 pt-4 border-t border-line">
                  <ReviewActions report={report} busy={busy} run={run} editing={editing} onEdit={() => setEditing(true)} />
                </div>
              </Card>
              {!isDraft && <ShareCard report={report} busy={busy} run={run} />}
              {!isDraft && <SendCard report={report} busy={busy} run={run} />}
              <Checks findings={report.findings} />
            </aside>
          )}
        </div>
      </PageBody>
    </div>
  )
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-ink text-right">{children}</dd>
    </div>
  )
}

function BackLink() {
  return (
    <Link to="/reports" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
      <ArrowLeft size={14} aria-hidden="true" />
      All reports
    </Link>
  )
}

function ReviewActions({ report, busy, run, editing, onEdit }) {
  if (report.status !== 'draft') {
    return (
      <Button
        variant="ghost"
        size="sm"
        icon={Undo2}
        busy={busy === 'reopen'}
        className="-ml-2"
        onClick={() => {
          if (window.confirm('Move this report back to draft? The client will no longer see it, and its share link will stop working.')) {
            run('reopen', () => reopenReport(report.id), 'The report is a draft again.')
          }
        }}
      >
        Reopen as draft
      </Button>
    )
  }

  const blocked = report.findings.filter((f) => f.internal && f.severity === 'action')
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-muted leading-relaxed">
        Check the numbers and the write-up, edit anything that needs it, then approve. The client sees it only after approval.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" icon={Pencil} onClick={onEdit} disabled={editing || Boolean(busy)}>
          Edit write-up
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          busy={busy === 'regenerate'}
          disabled={editing}
          onClick={() => {
            if (window.confirm('Rebuild this draft with the latest synced numbers? Edits to the write-up will be replaced.')) {
              run('regenerate', () => regenerateReport(report.id), 'The draft was rebuilt with the latest numbers.')
            }
          }}
        >
          Refresh numbers
        </Button>
      </div>
      <Button
        icon={CircleCheck}
        busy={busy === 'approve'}
        disabled={editing || blocked.length > 0}
        className="w-full"
        onClick={() => run('approve', () => approveReport(report.id), 'Approved. You can now share or email it.')}
      >
        Approve report
      </Button>
      {blocked.length > 0 && (
        <p className="text-xs text-negative">Fix the data problems listed under Checks and refresh the numbers to approve.</p>
      )}
    </div>
  )
}

function ShareCard({ report, busy, run }) {
  const [days, setDays] = useState(90)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report.share_url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy this link:', report.share_url)
    }
  }

  return (
    <Card title="Web link" description={report.share_url ? `Works until ${formatTimestamp(report.share_expires_at)}` : 'A page anyone with the link can open, no sign-in needed'}>
      {report.share_url ? (
        <div className="space-y-2">
          <input readOnly value={report.share_url} aria-label="Share link" className={`${inputClass} h-8 text-xs`} onFocus={(e) => e.target.select()} />
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" icon={copied ? CircleCheck : Copy} onClick={copy} className="flex-1">
              {copied ? 'Copied' : 'Copy link'}
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={Link2Off}
              busy={busy === 'unshare'}
              onClick={() => run('unshare', () => unshareReport(report.id), 'The link no longer works.')}
            >
              Turn off
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            run('share', () => shareReport(report.id, Number(days)), 'Link created.')
          }}
        >
          <Field label="Works for (days)" htmlFor="share-days" className="w-28">
            <input id="share-days" type="number" min={1} max={365} required value={days} onChange={(e) => setDays(e.target.value)} className={`${inputClass} h-8`} />
          </Field>
          <Button type="submit" variant="secondary" size="sm" icon={Link2} busy={busy === 'share'} className="flex-1">
            Create link
          </Button>
        </form>
      )}
    </Card>
  )
}

function SendCard({ report, busy, run }) {
  const [to, setTo] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const recipients = to.split(/[\s,;]+/).filter(Boolean)
    run(
      'send',
      () => sendReport(report.id, { to: recipients, message: message.trim() }),
      recipients.length ? `Emailed to ${recipients.join(', ')}.` : "Emailed to the client's contact address.",
    )
  }

  return (
    <Card title="Email" description="Sends the PDF as an attachment">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="To" htmlFor="send-to" hint="Leave empty to use the client's contact email.">
          <input id="send-to" type="text" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputClass} h-8`} placeholder="name@client.com" />
        </Field>
        <Field label="Message" htmlFor="send-message" hint="Optional. A short standard note is used otherwise.">
          <textarea id="send-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className={textareaClass} />
        </Field>
        <Button type="submit" size="sm" icon={Send} busy={busy === 'send'} className="w-full">
          {report.sent_at ? 'Send again' : 'Send report'}
        </Button>
      </form>
    </Card>
  )
}

// The rule checks behind the write-up. Internal ones are data problems clients never see.
function Checks({ findings }) {
  if (!findings?.length) return null
  return (
    <Card title="Checks" description="What the rules found in this month's numbers">
      <ul className="space-y-4">
        {findings.map((f, i) => (
          <li key={`${f.code}-${i}`}>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={SEVERITY[f.severity]?.tone}>{SEVERITY[f.severity]?.label ?? f.severity}</Badge>
              {f.internal && <Badge>Internal only</Badge>}
            </div>
            <p className="mt-1.5 text-[13px] font-medium text-ink">{f.title}</p>
            <p className="text-[13px] text-muted mt-0.5 leading-relaxed">{f.detail}</p>
            {f.recommendation && <p className="text-[13px] text-ink mt-1 leading-relaxed">→ {f.recommendation}</p>}
          </li>
        ))}
      </ul>
    </Card>
  )
}
