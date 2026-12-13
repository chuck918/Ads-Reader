import { useState } from 'react'
import { KeyRound, Monitor, Moon, Sun } from 'lucide-react'
import TopBar, { PageBody } from '../../components/TopBar'
import { Alert, Badge, Button, Card, Field, inputClass } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useInsights } from '../../contexts/InsightsContext'
import { useTheme } from '../../contexts/ThemeContext'
import { changePassword, roleLabel } from '../../services/users'
import { errorMessage } from '../../utils/format'

const MIN_PASSWORD_LENGTH = 8
const APPEARANCE = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Match device', icon: Monitor },
]

export default function Profile() {
  const { user } = useAuth()
  const { clients } = useInsights()
  const initials = (user?.name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

  return (
    <div>
      <TopBar title="Profile" />
      <PageBody width="max-w-3xl" className="space-y-5">
        <Card>
          <div className="flex items-center gap-4">
            <span className="h-14 w-14 rounded-full bg-accent-soft text-accent text-lg font-semibold flex items-center justify-center shrink-0">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold text-ink truncate">{user?.name}</p>
              <p className="text-sm text-muted truncate">{user?.email}</p>
            </div>
            <div className="ml-auto">
              <Badge tone="accent">{roleLabel(user?.role)}</Badge>
            </div>
          </div>
          {user?.role === 'client' && (
            <p className="mt-4 pt-4 border-t border-line text-sm">
              <span className="text-muted">You can see reports for </span>
              <span className="text-ink">{clients.map((c) => c.name).join(', ') || '—'}</span>
            </p>
          )}
          <p className="mt-4 text-xs text-muted">To change your name or email, ask an administrator.</p>
        </Card>
        <Appearance />
        <ChangePassword />
      </PageBody>
    </div>
  )
}

function Appearance() {
  const { preference, setPreference } = useTheme()
  return (
    <Card title="Appearance" description="Saved on this device">
      <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-2">
        {APPEARANCE.map(({ value, label, icon: Icon }) => {
          const active = preference === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setPreference(value)}
              className={`h-20 rounded-lg border flex flex-col items-center justify-center gap-2 text-[13px] font-medium transition-colors ${
                active ? 'border-accent bg-accent-soft/60 text-ink ring-1 ring-accent' : 'border-line text-muted hover:text-ink hover:bg-subtle'
              }`}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </button>
          )
        })}
      </div>
    </Card>
  )
}

function ChangePassword() {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (form.next !== form.confirm) {
      setStatus({ type: 'error', text: "The new passwords don't match." })
      return
    }
    setBusy(true)
    setStatus(null)
    try {
      await changePassword(form.current, form.next)
      setForm({ current: '', next: '', confirm: '' })
      setStatus({ type: 'success', text: 'Your password was changed.' })
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'The password could not be changed.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Password">
      <form onSubmit={handleSubmit} className="space-y-5 max-w-sm">
        <Field label="Current password" htmlFor="pw-current">
          <input id="pw-current" type="password" required autoComplete="current-password" value={form.current} onChange={set('current')} disabled={busy} className={inputClass} />
        </Field>
        <Field label="New password" htmlFor="pw-next" hint={`At least ${MIN_PASSWORD_LENGTH} characters`}>
          <input id="pw-next" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" value={form.next} onChange={set('next')} disabled={busy} className={inputClass} />
        </Field>
        <Field label="Repeat new password" htmlFor="pw-confirm">
          <input id="pw-confirm" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} disabled={busy} className={inputClass} />
        </Field>
        <Button type="submit" icon={KeyRound} busy={busy}>{busy ? 'Saving...' : 'Change password'}</Button>
      </form>
      <Alert status={status} className="mt-4" />
    </Card>
  )
}
