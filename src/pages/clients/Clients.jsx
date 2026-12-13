import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building2, CircleAlert, Link2, Pause, Play, Plug, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import TopBar, { PageBody } from '../../components/TopBar'
import LoadingIndicator from '../../components/LoadingIndicator'
import { Alert, Badge, Button, Card, Checkbox, EmptyState, Field, inputClass, Select } from '../../components/ui'
import { useInsights } from '../../contexts/InsightsContext'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import {
  createAdAccount,
  createClient,
  deleteAdAccount,
  listAdAccounts,
  PLATFORMS,
  platformLabel,
  syncAdAccount,
  syncClient,
  updateAdAccount,
  updateClient,
} from '../../services/clients'
import { listCredentials } from '../../services/users'
import { platformColor } from '../../utils/chartColors'
import { errorMessage, formatTimestamp } from '../../utils/format'

const NEW = 'new'

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

export default function Clients() {
  const { clients, clientsLoading, reloadClients } = useInsights()
  const [selected, setSelected] = useState(null) // client id, NEW, or null
  const [query, setQuery] = useState('')
  const [showInactive, setShowInactive] = useState(false)

  const client = clients.find((c) => c.id === selected) ?? null
  const inactiveCount = clients.filter((c) => !c.is_active).length
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return clients
      .filter((c) => showInactive || c.is_active || c.id === selected)
      .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.industry ?? '').toLowerCase().includes(q))
  }, [clients, query, showInactive, selected])

  return (
    <div>
      <TopBar title="Clients" subtitle={`${clients.length - inactiveCount} active`}>
        <Button icon={Plus} onClick={() => setSelected(NEW)}>New client</Button>
      </TopBar>
      <PageBody width="max-w-6xl" className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
        <Card padded={false} className="lg:sticky lg:top-20">
          <div className="p-3 border-b border-line">
            <div className="relative">
              <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clients"
                aria-label="Search clients"
                className={`${inputClass} h-8 pl-8`}
              />
            </div>
          </div>
          <div className="p-1.5 max-h-[60vh] overflow-y-auto">
            {clientsLoading && clients.length === 0 && <LoadingIndicator message="Loading..." />}
            {!clientsLoading && visible.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-muted">{clients.length ? 'No clients match.' : 'No clients yet.'}</p>
            )}
            <ul>
              {visible.map((c) => {
                const active = selected === c.id
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(c.id)}
                      aria-current={active ? 'true' : undefined}
                      className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-3 transition-colors ${
                        active ? 'bg-accent-soft' : 'hover:bg-subtle'
                      }`}
                    >
                      <span
                        className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-xs font-semibold text-white"
                        style={{ backgroundColor: c.brand_color || 'rgb(var(--muted))' }}
                        aria-hidden="true"
                      >
                        {initials(c.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm ${active ? 'font-semibold text-ink' : 'font-medium text-ink'}`}>{c.name}</span>
                        <span className="block truncate text-xs text-muted">{c.industry || 'No industry set'}</span>
                      </span>
                      {!c.is_active && <Badge>Inactive</Badge>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
          {inactiveCount > 0 && (
            <div className="px-3 py-2.5 border-t border-line">
              <Checkbox label={`Show inactive (${inactiveCount})`} checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            </div>
          )}
        </Card>

        <div className="space-y-5 min-w-0">
          {selected === NEW && (
            <ClientForm
              key="new"
              onSaved={(created) => {
                reloadClients()
                setSelected(created.id)
              }}
              onCancel={() => setSelected(null)}
            />
          )}
          {client && (
            <>
              <ClientForm key={client.id} client={client} onSaved={reloadClients} />
              <AdAccounts key={`accounts-${client.id}`} client={client} />
            </>
          )}
          {!selected && (
            <Card>
              <EmptyState
                icon={Building2}
                title="Choose a client"
                action={<Button variant="secondary" icon={Plus} onClick={() => setSelected(NEW)}>Add a client</Button>}
              >
                Edit a client's details and link their ad accounts. Once the accounts are synced, their numbers appear on the
                dashboards and in the monthly reports.
              </EmptyState>
            </Card>
          )}
        </div>
      </PageBody>
    </div>
  )
}

const blankClient = {
  name: '',
  industry: '',
  contact_email: '',
  currency: 'USD',
  monthly_budget: '',
  brand_color: '',
  benchmark_opt_in: false,
  is_active: true,
}

const HEX = /^#[0-9a-fA-F]{6}$/

function ClientForm({ client, onSaved, onCancel }) {
  const { clients } = useInsights()
  const [form, setForm] = useState(() =>
    client
      ? Object.fromEntries(Object.keys(blankClient).map((k) => [k, client[k] ?? blankClient[k]]))
      : blankClient,
  )
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  const industries = useMemo(() => [...new Set(clients.map((c) => c.industry).filter(Boolean))].sort(), [clients])

  const set = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setStatus(null)
    const body = {
      ...form,
      name: form.name.trim(),
      industry: form.industry.trim() || null,
      contact_email: form.contact_email.trim() || null,
      currency: form.currency.trim().toUpperCase(),
      monthly_budget: form.monthly_budget === '' ? null : Number(form.monthly_budget),
      brand_color: form.brand_color.trim() || null,
    }
    try {
      const saved = client ? await updateClient(client.id, body) : await createClient(body)
      setStatus({ type: 'success', text: client ? 'Saved.' : 'Client added. Now link their ad accounts.' })
      onSaved?.(saved)
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'The client could not be saved.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title={client ? 'Client details' : 'New client'} description={client ? client.name : 'Add the basics now. You can change them any time.'}>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
        <Field label="Name" htmlFor="c-name">
          <input id="c-name" required value={form.name} onChange={set('name')} className={inputClass} />
        </Field>
        <Field label="Industry" htmlFor="c-industry" hint="Groups clients for benchmarks, e.g. Retail">
          <input id="c-industry" list="c-industries" value={form.industry} onChange={set('industry')} className={inputClass} />
          <datalist id="c-industries">
            {industries.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </Field>
        <Field label="Contact email" htmlFor="c-email" hint="Where reports are emailed by default">
          <input id="c-email" type="email" value={form.contact_email} onChange={set('contact_email')} className={inputClass} />
        </Field>
        <Field label="Currency" htmlFor="c-currency" hint="3-letter code, e.g. USD, GHS">
          <input id="c-currency" required minLength={3} maxLength={3} value={form.currency} onChange={set('currency')} className={`${inputClass} uppercase`} />
        </Field>
        <Field label="Monthly ad budget" htmlFor="c-budget" hint="Optional. Reports flag over- and underspending.">
          <input id="c-budget" type="number" min={0} step="0.01" value={form.monthly_budget} onChange={set('monthly_budget')} className={inputClass} />
        </Field>
        <Field label="Brand color" htmlFor="c-color" hint="Optional. Used on the client's PDF and web reports.">
          <div className="flex gap-2">
            <input
              type="color"
              aria-label="Pick brand color"
              value={HEX.test(form.brand_color) ? form.brand_color : '#105243'}
              onChange={set('brand_color')}
              className="h-9 w-10 shrink-0 rounded-lg border border-line bg-surface p-1 cursor-pointer"
            />
            <input id="c-color" pattern="#[0-9a-fA-F]{6}" value={form.brand_color} onChange={set('brand_color')} className={inputClass} placeholder="#105243" />
          </div>
        </Field>
        <div className="md:col-span-2 space-y-3 pt-1">
          <Checkbox
            label="Include in anonymous industry benchmarks"
            description="Only with the client's agreement. Their name and figures are never shown individually."
            checked={form.benchmark_opt_in}
            onChange={set('benchmark_opt_in')}
          />
          {client && (
            <Checkbox
              label="Active"
              description="Inactive clients are skipped by the nightly sync and the monthly reports."
              checked={form.is_active}
              onChange={set('is_active')}
            />
          )}
        </div>
        <div className="md:col-span-2 flex flex-wrap items-center gap-2 pt-4 border-t border-line">
          <Button type="submit" busy={busy}>{client ? 'Save changes' : 'Add client'}</Button>
          {onCancel && <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>}
        </div>
      </form>
      <Alert status={status} className="mt-4" />
    </Card>
  )
}

function AdAccounts({ client }) {
  const { isAdmin } = useAuth()
  const { theme } = useTheme()
  const { reload: reloadDashboards } = useInsights()
  const [accounts, setAccounts] = useState(null)
  const [credentials, setCredentials] = useState([])
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(null)

  const load = useCallback(async () => {
    try {
      const [accountList, credentialList] = await Promise.all([listAdAccounts(client.id), listCredentials()])
      setAccounts(accountList)
      setCredentials(credentialList)
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'Could not load the ad accounts.') })
    }
  }, [client.id])

  useEffect(() => {
    load()
  }, [load])

  const credentialLabel = (id) => credentials.find((c) => c.id === id)?.label

  const run = async (name, action, success) => {
    setBusy(name)
    setStatus(null)
    try {
      const message = await action()
      setStatus({ type: 'success', text: message ?? success })
      await load()
      reloadDashboards()
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'That did not work. Please try again.') })
    } finally {
      setBusy(null)
    }
  }

  const describeSync = (results) => {
    const failed = results.filter((r) => r.error)
    const rows = results.reduce((n, r) => n + r.rows, 0)
    if (results.length === 0) return 'No active ad accounts to sync.'
    if (failed.length) return `Synced with problems: ${failed.length} of ${results.length} accounts failed. See the errors below.`
    return `Synced ${results.length} account${results.length === 1 ? '' : 's'} (${rows.toLocaleString()} rows).`
  }

  return (
    <Card
      title="Ad accounts"
      description="The platform accounts whose results feed this client's dashboards and reports"
      actions={
        accounts?.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            busy={busy === 'sync-all'}
            onClick={() => run('sync-all', async () => describeSync(await syncClient(client.id)))}
          >
            {busy === 'sync-all' ? 'Syncing...' : 'Sync all'}
          </Button>
        )
      }
    >
      <Alert status={status} className="mb-4" />
      {!accounts && !status && <LoadingIndicator message="Loading..." />}
      {accounts?.length === 0 && (
        <EmptyState icon={Plug} title="No ad accounts linked yet" className="!py-8">
          Link one below, then sync it to pull in its results.
        </EmptyState>
      )}
      {accounts?.length > 0 && (
        <ul className="rounded-lg border border-line divide-y divide-line mb-6">
          {accounts.map((a) => (
            <li key={a.id} className="p-3.5 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: platformColor(theme, a.platform) }} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                    {a.name}
                    {!a.is_active && <Badge>Paused</Badge>}
                    {a.is_active && a.last_sync_error && <Badge tone="red">Sync failing</Badge>}
                  </p>
                  <p className="text-[13px] text-muted mt-0.5">
                    {platformLabel(a.platform)} · {a.external_id}
                    {a.currency && ` · ${a.currency}`} ·{' '}
                    {credentialLabel(a.credential_id) ?? <span className="text-negative">no login selected</span>}
                  </p>
                  <p className="text-xs text-faint mt-0.5">Last synced {formatTimestamp(a.last_synced_at)}</p>
                  {a.last_sync_error && (
                    <p className="mt-1.5 flex gap-1.5 text-[13px] text-negative">
                      <CircleAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                      {a.last_sync_error}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={RefreshCw}
                  busy={busy === `sync-${a.id}`}
                  disabled={!a.credential_id}
                  onClick={() =>
                    run(`sync-${a.id}`, async () => {
                      const result = await syncAdAccount(a.id)
                      return result.error ? `Sync failed: ${result.error}` : `Synced ${result.rows.toLocaleString()} rows.`
                    })
                  }
                >
                  Sync
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  icon={a.is_active ? Pause : Play}
                  aria-label={a.is_active ? `Pause ${a.name}` : `Resume ${a.name}`}
                  title={a.is_active ? 'Pause syncing' : 'Resume syncing'}
                  busy={busy === `toggle-${a.id}`}
                  onClick={() =>
                    run(
                      `toggle-${a.id}`,
                      () => updateAdAccount(a.id, { is_active: !a.is_active }).then(() => null),
                      a.is_active ? 'Paused: it will no longer sync.' : 'Resumed.',
                    )
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  icon={Trash2}
                  className="hover:text-negative"
                  aria-label={`Remove ${a.name}`}
                  title="Remove"
                  busy={busy === `delete-${a.id}`}
                  onClick={() => {
                    if (window.confirm(`Remove ${a.name}? Its synced numbers are deleted too. Reports already made keep their numbers.`)) {
                      run(`delete-${a.id}`, () => deleteAdAccount(a.id).then(() => null), 'Removed.')
                    }
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <AddAccountForm
        credentials={credentials}
        isAdmin={isAdmin}
        busy={busy === 'add'}
        onAdd={(account) => run('add', () => createAdAccount(client.id, account).then(() => null), 'Ad account linked. Sync it to pull in its results.')}
      />
    </Card>
  )
}

function AddAccountForm({ credentials, isAdmin, busy, onAdd }) {
  const [form, setForm] = useState({ platform: PLATFORMS[0].value, external_id: '', name: '', currency: '', credential_id: '' })
  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))
  const matching = credentials.filter((c) => c.platform === form.platform)

  // Pick the only matching login automatically.
  const credentialId = form.credential_id || (matching.length === 1 ? String(matching[0].id) : '')

  const handleSubmit = (event) => {
    event.preventDefault()
    onAdd({
      platform: form.platform,
      external_id: form.external_id.trim(),
      name: form.name.trim(),
      currency: form.currency.trim().toUpperCase() || null,
      credential_id: credentialId ? Number(credentialId) : null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg bg-subtle/50 p-4">
      <h3 className="text-sm font-semibold text-ink mb-4">Link an ad account</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
        <Field label="Platform" htmlFor="a-platform">
          <Select
            id="a-platform"
            value={form.platform}
            onChange={(e) => setForm((prev) => ({ ...prev, platform: e.target.value, credential_id: '' }))}
          >
            {PLATFORMS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </Select>
        </Field>
        <Field
          label="Platform login"
          htmlFor="a-credential"
          hint={matching.length === 0 ? (isAdmin ? 'Add one under Users & access → Platform logins.' : 'Ask an admin to add one.') : undefined}
        >
          <Select id="a-credential" required value={credentialId} onChange={set('credential_id')}>
            <option value="" disabled>{matching.length ? 'Choose a login' : 'No logins for this platform'}</option>
            {matching.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Account ID" htmlFor="a-external" hint={ACCOUNT_ID_HINTS[form.platform]}>
          <input id="a-external" required value={form.external_id} onChange={set('external_id')} className={inputClass} />
        </Field>
        <Field label="Name" htmlFor="a-name" hint="How it appears in reports">
          <input id="a-name" required value={form.name} onChange={set('name')} className={inputClass} />
        </Field>
        <Field label="Account currency" htmlFor="a-currency" hint="Optional. Reports warn if it differs from the client's.">
          <input id="a-currency" maxLength={3} value={form.currency} onChange={set('currency')} className={`${inputClass} uppercase`} />
        </Field>
      </div>
      <Button type="submit" icon={Link2} className="mt-5" busy={busy} disabled={!credentialId}>
        Link account
      </Button>
    </form>
  )
}

const ACCOUNT_ID_HINTS = {
  meta: 'Ad account ID, with or without act_',
  google_ads: 'Customer ID, e.g. 123-456-7890',
  tiktok: 'Advertiser ID',
  linkedin: 'Sponsored account ID',
}
