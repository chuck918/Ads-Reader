import { useState } from 'react'
import { useSidebar } from '../../contexts/SidebarContext'
import { useAuth } from '../../contexts/AuthContext'
import { createUser, USER_ROLES } from '../../services/users'
import { errorMessage } from '../../utils/format'

const MIN_PASSWORD_LENGTH = 8
const emptyForm = { name: '', email: '', password: '', role: USER_ROLES[0].value }

export default function Settings() {
  const { toggleSidebar, sidebarClosed, isMobile } = useSidebar()
  const { isAdmin } = useAuth()

  const position = isMobile
    ? 'left-0 w-full'
    : sidebarClosed
      ? 'left-[100px] w-[calc(100%-100px)]'
      : 'left-[260px] w-[calc(100%-260px)]'

  return (
    <div>
      <div
        className={`fixed top-0 ${position} h-[60px] bg-transparent backdrop-blur-sm flex items-center gap-2 px-4 shadow-md z-[2000] transition-all duration-300`}
      >
        <button
          type="button"
          onClick={toggleSidebar}
          className="bg-transparent border-none p-2 rounded text-gray-800 hover:bg-gray-100 cursor-pointer md:hidden"
          aria-label="Toggle sidebar"
        >
          <span className="material-symbols-outlined text-2xl">menu</span>
        </button>
      </div>

      <div className="p-5">
        <div className="mt-4 bg-white p-6 rounded-lg shadow-sm max-w-3xl">
          <h2 className="text-2xl font-semibold mb-1">Settings</h2>
          {isAdmin ? (
            <CreateUserForm />
          ) : (
            <p className="text-gray-600 mt-4">Only administrators can manage user accounts.</p>
          )}
        </div>
      </div>
    </div>
  )
}

function CreateUserForm() {
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState(null) // { type: 'success' | 'error', text }
  const [created, setCreated] = useState([])

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    const user = { ...form, name: form.name.trim(), email: form.email.trim() }

    if (user.password.length < MIN_PASSWORD_LENGTH) {
      setStatus({ type: 'error', text: `The password must be at least ${MIN_PASSWORD_LENGTH} characters.` })
      return
    }

    setSubmitting(true)
    setStatus(null)
    try {
      const response = await createUser(user)
      const roleLabel = USER_ROLES.find((r) => r.value === user.role)?.label ?? user.role
      setCreated((prev) => [{ name: user.name, email: user.email, role: roleLabel }, ...prev])
      setForm(emptyForm)
      setStatus({
        type: 'success',
        text:
          (typeof response?.message === 'string' && response.message) ||
          `${user.email} can now sign in. Share the password with them securely.`,
      })
    } catch (error) {
      setStatus({ type: 'error', text: errorMessage(error, 'The user could not be created.') })
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary disabled:bg-gray-100'

  return (
    <>
      <h3 className="text-xl font-semibold mt-6 mb-1 border-t pt-4">Create a user</h3>
      <p className="text-sm text-gray-600 mb-4">Clients can view the dashboards. Admins can also create users.</p>

      {status && (
        <div
          role={status.type === 'error' ? 'alert' : 'status'}
          className={`mb-4 p-3 rounded text-sm border ${
            status.type === 'error'
              ? 'bg-red-50 text-red-800 border-red-200'
              : 'bg-green-50 text-green-800 border-green-200'
          }`}
        >
          {status.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Full name" htmlFor="new-user-name">
          <input
            id="new-user-name"
            type="text"
            required
            autoComplete="off"
            value={form.name}
            onChange={update('name')}
            disabled={submitting}
            className={inputClass}
          />
        </Field>
        <Field label="Email" htmlFor="new-user-email">
          <input
            id="new-user-email"
            type="email"
            required
            autoComplete="off"
            value={form.email}
            onChange={update('email')}
            disabled={submitting}
            className={inputClass}
          />
        </Field>
        <Field label="Password" htmlFor="new-user-password" hint={`At least ${MIN_PASSWORD_LENGTH} characters`}>
          <input
            id="new-user-password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            value={form.password}
            onChange={update('password')}
            disabled={submitting}
            className={inputClass}
          />
        </Field>
        <Field label="Role" htmlFor="new-user-role">
          <select
            id="new-user-role"
            value={form.role}
            onChange={update('role')}
            disabled={submitting}
            className={inputClass}
          >
            {USER_ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-gray-900 hover:bg-gray-800 text-white font-medium py-2.5 px-4 rounded-lg disabled:opacity-60 disabled:cursor-wait"
          >
            {submitting ? 'Creating user...' : 'Create user'}
          </button>
        </div>
      </form>

      {created.length > 0 && (
        <div className="mt-8">
          <h4 className="text-lg font-medium mb-2">Created in this session</h4>
          <p className="text-sm text-gray-500 mb-3">
            The backend doesn't provide a list of existing users yet, so only users created here since you opened this
            page are shown.
          </p>
          <ul className="divide-y border rounded-lg">
            {created.map((user) => (
              <li key={user.email} className="px-4 py-2 text-sm flex justify-between gap-4">
                <span className="font-medium text-gray-900">{user.name || user.email}</span>
                <span className="text-gray-600">{user.email}</span>
                <span className="text-gray-500">{user.role}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function Field({ label, htmlFor, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  )
}
