import { useCallback, useEffect, useMemo, useState } from 'react'
import { KeyRound, Lock, Plus, Search, Trash2, UserPlus, X } from 'lucide-react'
import TopBar, { PageBody } from '../../components/TopBar'
import LoadingIndicator from '../../components/LoadingIndicator'
import { Alert, Badge, Button, Card, Checkbox, DataTable, EmptyState, Field, inputClass, Segmented, Select } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useInsights } from '../../contexts/InsightsContext'
import { useTheme } from '../../contexts/ThemeContext'
import { PLATFORMS, platformLabel } from '../../services/clients'
import {
  createCredential,
  createUser,
  CREDENTIAL_FIELDS,
  deleteCredential,
  listCredentials,
  listUsers,
  roleLabel,
  updateUser,
  USER_ROLES,
} from '../../services/users'
import { platformColor } from '../../utils/chartColors'
import { errorMessage, formatTimestamp } from '../../utils/format'

const MIN_PASSWORD_LENGTH = 8
const TABS = [
  { value: 'users', label: 'Users' },
  { value: 'logins', label: 'Platform logins' },
]
const ROLE_TONES = { admin: 'accent', staff: 'blue', client: 'gray' }

export default function Settings() {
  const { isAdmin } = useAuth()
  const [tab, setTab] = useState('users')

  return (
    <div>
      <TopBar title="Users & access" subtitle="Who can sign in, and how AdsReader reads the ad platforms">
        {isAdmin && <Segmented options={TABS} value={tab} onChange={setTab} label="Section" />}
      </TopBar>
      <PageBody width="max-w-5xl">
        {!isAdmin ? (
          <Card>
            <EmptyState icon={Lock} title="Admins only">Only administrators can manage users and platform logins.</EmptyState>
          </Card>
        ) : tab === 'users' ? (
          <Users />
        ) : (
          <Credentials />
        )}
      </PageBody>
    </div>
  )
}

// --- Users --------------------------------------------------------------------------

function Users() {
  const { user: me } = useAuth()
  const { clients } = useInsights()
  const [users, setUsers] = useState(null)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(null)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)

  const load = useCallback(() => {
    listUsers()
      .then(setUsers)
      .catch((err) => setStatus({ type: 'error', text: errorMessage(err, 'Could not load users.') }))
  }, [])

  useEffect(load, [load])

  const clientNames = (ids) =>
    ids.map((id) => clients.find((c) => c.id === id)?.name ?? `Client ${id}`).join(', ') || '—'

  const toggleActive = async (user) => {
    setBusy(user.id)
    setStatus(null)
    try {
      await updateUser(user.id, { is_active: !user.is_active })
      setStatus({ type: 'success', text: `${user.email} ${user.is_active ? 'can no longer sign in' : 'can sign in again'}.` })
      load()
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'The user could not be updated.') })
    } finally {
      setBusy(null)
    }
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (users ?? []).filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
  }, [users, query])

  const columns = [
    {
      key: 'name',
      label: 'Person',
      render: (u) => (
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-8 w-8 shrink-0 rounded-full bg-subtle text-muted text-xs font-semibold flex items-center justify-center">
            {u.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')}
          </span>
          <div className="min-w-0">
            <p className="font-medium text-ink truncate">
              {u.name} {u.id === me?.id && <span className="text-xs font-normal text-muted">(you)</span>}
            </p>
            <p className="text-xs text-muted truncate">{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'role', label: 'Role', render: (u) => <Badge tone={ROLE_TONES[u.role]}>{roleLabel(u.role)}</Badge> },
    {
      key: 'clients',
      label: 'Can see',
      className: 'text-muted max-w-[260px] truncate',
      render: (u) => (u.role === 'client' ? clientNames(u.client_ids) : 'All clients'),
    },
    {
      key: 'status',
      label: 'Status',
      render: (u) => (u.is_active ? <Badge tone="green" dot>Active</Badge> : <Badge dot>Deactivated</Badge>),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (u) =>
        u.id !== me?.id && (
          <Button variant={u.is_active ? 'ghost' : 'secondary'} size="sm" busy={busy === u.id} onClick={() => toggleActive(u)}>
            {u.is_active ? 'Deactivate' : 'Reactivate'}
          </Button>
        ),
    },
  ]

  return (
    <div className="space-y-5">
      <Alert status={status} />
      {adding && (
        <CreateUserForm
          clients={clients}
          onClose={() => setAdding(false)}
          onCreated={(text) => {
            setStatus({ type: 'success', text })
            setAdding(false)
            load()
          }}
        />
      )}
      <Card
        padded={false}
        title="Users"
        description={users ? `${users.filter((u) => u.is_active).length} people can sign in` : undefined}
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                aria-label="Search users"
                className={`${inputClass} h-8 w-44 pl-8`}
              />
            </div>
            {!adding && (
              <Button size="sm" icon={UserPlus} onClick={() => setAdding(true)}>
                Add user
              </Button>
            )}
          </div>
        }
      >
        {!users && !status ? (
          <LoadingIndicator message="Loading users..." />
        ) : (
          <DataTable columns={columns} rows={rows} rowKey={(u) => u.id} empty="No users match." />
        )}
      </Card>
    </div>
  )
}

const emptyUser = { name: '', email: '', password: '', role: 'client', client_ids: [] }

function CreateUserForm({ clients, onCreated, onClose }) {
  const [form, setForm] = useState(emptyUser)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))
  const toggleClient = (id) =>
    setForm((prev) => ({
      ...prev,
      client_ids: prev.client_ids.includes(id) ? prev.client_ids.filter((c) => c !== id) : [...prev.client_ids, id],
    }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (form.role === 'client' && form.client_ids.length === 0) {
      setStatus({ type: 'error', text: 'Choose which client this person belongs to.' })
      return
    }
    setBusy(true)
    setStatus(null)
    try {
      const user = await createUser({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        client_ids: form.role === 'client' ? form.client_ids : [],
      })
      onCreated(`${user.email} can now sign in. Share the password with them securely.`)
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'The user could not be created.') })
      setBusy(false)
    }
  }

  return (
    <Card
      title="Add a user"
      description="They sign in with this email and password."
      actions={<Button variant="ghost" size="icon" icon={X} aria-label="Close" onClick={onClose} />}
    >
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
          <Field label="Full name" htmlFor="u-name">
            <input id="u-name" required autoComplete="off" value={form.name} onChange={set('name')} disabled={busy} className={inputClass} />
          </Field>
          <Field label="Email" htmlFor="u-email">
            <input id="u-email" type="email" required autoComplete="off" value={form.email} onChange={set('email')} disabled={busy} className={inputClass} />
          </Field>
          <Field label="Password" htmlFor="u-password" hint={`At least ${MIN_PASSWORD_LENGTH} characters`}>
            <input
              id="u-password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              value={form.password}
              onChange={set('password')}
              disabled={busy}
              className={inputClass}
            />
          </Field>
          <Field label="Role" htmlFor="u-role" hint={USER_ROLES.find((r) => r.value === form.role)?.description}>
            <Select id="u-role" value={form.role} onChange={set('role')} disabled={busy}>
              {USER_ROLES.map((role) => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </Select>
          </Field>
          {form.role === 'client' && (
            <fieldset className="md:col-span-2">
              <legend className="block text-[13px] font-medium text-ink mb-2">Can see reports for</legend>
              {clients.length === 0 ? (
                <p className="text-sm text-muted">Add a client first, on the Clients page.</p>
              ) : (
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 rounded-lg border border-line p-3 max-h-48 overflow-y-auto">
                  {clients.map((c) => (
                    <Checkbox key={c.id} label={c.name} checked={form.client_ids.includes(c.id)} onChange={() => toggleClient(c.id)} disabled={busy} />
                  ))}
                </div>
              )}
            </fieldset>
          )}
        </div>
        <Alert status={status} className="mt-4" />
        <div className="mt-5 pt-4 border-t border-line flex gap-2">
          <Button type="submit" icon={UserPlus} busy={busy}>{busy ? 'Adding...' : 'Add user'}</Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        </div>
      </form>
    </Card>
  )
}

// --- Platform logins -------------------------------------------------------------------

function Credentials() {
  const { theme } = useTheme()
  const [credentials, setCredentials] = useState(null)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(null)
  const [adding, setAdding] = useState(false)

  const load = useCallback(() => {
    listCredentials()
      .then(setCredentials)
      .catch((err) => setStatus({ type: 'error', text: errorMessage(err, 'Could not load platform logins.') }))
  }, [])

  useEffect(load, [load])

  const remove = async (credential) => {
    if (!window.confirm(`Delete "${credential.label}"? Ad accounts using it will stop syncing until you pick another login.`)) return
    setBusy(credential.id)
    setStatus(null)
    try {
      await deleteCredential(credential.id)
      setStatus({ type: 'success', text: 'Deleted.' })
      load()
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'The login could not be deleted.') })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <Alert status={status} />
      {adding && (
        <CredentialForm
          onClose={() => setAdding(false)}
          onCreated={() => {
            setStatus({ type: 'success', text: 'Saved. You can now link ad accounts that use it on the Clients page.' })
            setAdding(false)
            load()
          }}
        />
      )}
      <Card
        padded={false}
        title="Platform logins"
        description="Tokens are stored encrypted and can't be viewed after saving. To change one, add a new login and delete the old one."
        actions={!adding && <Button size="sm" icon={Plus} onClick={() => setAdding(true)}>Add login</Button>}
      >
        {!credentials && !status && <LoadingIndicator message="Loading..." />}
        {credentials?.length === 0 && (
          <EmptyState icon={KeyRound} title="No platform logins yet">
            Add the access token for each ad platform so AdsReader can read your clients' accounts.
          </EmptyState>
        )}
        {credentials?.length > 0 && (
          <ul className="divide-y divide-line border-t border-line">
            {credentials.map((c) => (
              <li key={c.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: platformColor(theme, c.platform) }} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{c.label}</p>
                    <p className="text-xs text-muted">
                      {platformLabel(c.platform)} · added {formatTimestamp(c.created_at)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  icon={Trash2}
                  className="hover:text-negative"
                  aria-label={`Delete ${c.label}`}
                  title="Delete"
                  busy={busy === c.id}
                  onClick={() => remove(c)}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

function CredentialForm({ onCreated, onClose }) {
  const [platform, setPlatform] = useState(PLATFORMS[0].value)
  const [label, setLabel] = useState('')
  const [secrets, setSecrets] = useState({})
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  const fields = CREDENTIAL_FIELDS[platform]

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setStatus(null)
    const values = Object.fromEntries(
      fields.map((f) => [f.key, (secrets[f.key] ?? '').trim()]).filter(([, value]) => value),
    )
    try {
      await createCredential({ platform, label: label.trim(), secrets: values })
      onCreated()
    } catch (err) {
      setStatus({ type: 'error', text: errorMessage(err, 'The login could not be saved.') })
      setBusy(false)
    }
  }

  return (
    <Card
      title="Add a platform login"
      actions={<Button variant="ghost" size="icon" icon={X} aria-label="Close" onClick={onClose} />}
    >
      <form onSubmit={handleSubmit} autoComplete="off">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
          <Field label="Platform" htmlFor="cr-platform">
            <Select
              id="cr-platform"
              value={platform}
              onChange={(e) => {
                setPlatform(e.target.value)
                setSecrets({})
              }}
              disabled={busy}
            >
              {PLATFORMS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </Select>
          </Field>
          <Field label="Name" htmlFor="cr-label" hint="e.g. Agency Business Manager">
            <input id="cr-label" required value={label} onChange={(e) => setLabel(e.target.value)} disabled={busy} className={inputClass} />
          </Field>
          {fields.map((f) => (
            <Field key={`${platform}-${f.key}`} label={f.optional ? `${f.label} (optional)` : f.label} htmlFor={`cr-${f.key}`}>
              <input
                id={`cr-${f.key}`}
                type={f.secret ? 'password' : 'text'}
                required={!f.optional}
                autoComplete="off"
                value={secrets[f.key] ?? ''}
                onChange={(e) => setSecrets((prev) => ({ ...prev, [f.key]: e.target.value }))}
                disabled={busy}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
        <Alert status={status} className="mt-4" />
        <div className="mt-5 pt-4 border-t border-line flex gap-2">
          <Button type="submit" icon={KeyRound} busy={busy}>{busy ? 'Saving...' : 'Save login'}</Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        </div>
      </form>
    </Card>
  )
}
