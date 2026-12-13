import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Building2,
  ChartColumnBig,
  ChartSpline,
  ChevronsUpDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Settings,
  Sun,
  Table2,
  User,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useSidebar } from '../contexts/SidebarContext'
import { useTheme } from '../contexts/ThemeContext'
import { roleLabel } from '../services/users'
import logoImage from '../../Assets/images/Picture1.png'

function navSections(isStaff, isAdmin) {
  return [
    ...(isStaff ? [{ label: 'Agency', items: [{ to: '/portfolio', icon: LayoutDashboard, label: 'All clients' }] }] : []),
    {
      label: 'Performance',
      items: [
        { to: '/home', icon: ChartColumnBig, label: 'Dashboard' },
        { to: '/overview', icon: Table2, label: 'Daily breakdown' },
        { to: '/analytics', icon: ChartSpline, label: 'Campaigns & trends' },
      ],
    },
    {
      label: 'Reporting',
      items: [
        { to: '/reports', icon: FileText, label: 'Monthly reports' },
        ...(isStaff ? [{ to: '/benchmarks', icon: Scale, label: 'Benchmarks' }] : []),
      ],
    },
    ...(isStaff
      ? [
          {
            label: 'Manage',
            items: [
              { to: '/clients', icon: Building2, label: 'Clients' },
              ...(isAdmin ? [{ to: '/settings', icon: Settings, label: 'Users & access' }] : []),
            ],
          },
        ]
      : []),
  ]
}

export default function Sidebar() {
  const { isStaff, isAdmin } = useAuth()
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar()
  // On small screens the drawer always shows labels.
  const compact = collapsed && !mobileOpen

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-surface border-r border-line transition-[width,transform] duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full w-64'
        } ${compact ? 'lg:w-[68px]' : 'lg:w-60'}`}
        aria-label="Main navigation"
      >
        <div className={`h-14 flex items-center gap-2.5 border-b border-line ${compact ? 'justify-center px-2' : 'px-4'}`}>
          <img src={logoImage} alt="" className="h-8 w-8 object-contain invert dark:invert-0" />
          {!compact && <span className="font-semibold tracking-tight text-ink">AdsReader</span>}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="ml-auto h-8 w-8 rounded-lg flex items-center justify-center text-muted hover:bg-subtle lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
          {navSections(isStaff, isAdmin).map((section) => (
            <div key={section.label}>
              {!compact && (
                <p className="px-2.5 mb-1 text-[11px] font-medium uppercase tracking-wider text-faint">{section.label}</p>
              )}
              <ul className="space-y-0.5">
                {section.items.map(({ to, icon: Icon, label }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      title={compact ? label : undefined}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 h-9 rounded-lg text-[13.5px] transition-colors ${
                          compact ? 'justify-center' : 'px-2.5'
                        } ${isActive ? 'bg-subtle text-ink font-medium' : 'text-muted hover:text-ink hover:bg-subtle/70'}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon size={18} strokeWidth={1.75} className={isActive ? 'text-accent' : ''} aria-hidden="true" />
                          {!compact && <span className="truncate">{label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-2.5 space-y-1">
          <UserMenu compact={compact} />
          <button
            type="button"
            onClick={toggleCollapsed}
            className={`hidden lg:flex items-center gap-3 h-8 w-full rounded-lg text-[13px] text-muted hover:text-ink hover:bg-subtle ${
              compact ? 'justify-center' : 'px-2.5'
            }`}
            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {compact ? <PanelLeftOpen size={17} strokeWidth={1.75} /> : <PanelLeftClose size={17} strokeWidth={1.75} />}
            {!compact && 'Collapse'}
          </button>
        </div>
      </aside>
    </>
  )
}

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
]

function UserMenu({ compact }) {
  const { user, logout } = useAuth()
  const { preference, setPreference } = useTheme()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !ref.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const initials = (user?.name || user?.email || '?')
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-2.5 w-full rounded-lg py-1.5 hover:bg-subtle ${compact ? 'justify-center' : 'px-2'}`}
      >
        <span className="h-8 w-8 shrink-0 rounded-full bg-accent-soft text-accent text-xs font-semibold flex items-center justify-center">
          {initials}
        </span>
        {!compact && (
          <>
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-[13px] font-medium text-ink truncate">{user?.name}</span>
              <span className="block text-xs text-muted truncate">{roleLabel(user?.role)}</span>
            </span>
            <ChevronsUpDown size={15} className="text-faint" aria-hidden="true" />
          </>
        )}
      </button>

      {open && (
        <div role="menu" className="absolute bottom-full left-0 mb-2 w-60 rounded-xl bg-surface shadow-pop p-1.5 z-50">
          <div className="px-2.5 py-2 border-b border-line mb-1.5">
            <p className="text-[13px] font-medium text-ink truncate">{user?.name}</p>
            <p className="text-xs text-muted truncate">{user?.email}</p>
          </div>
          <div className="px-2.5 py-1.5">
            <p className="text-xs text-muted mb-1.5">Appearance</p>
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-subtle">
              {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPreference(value)}
                  aria-pressed={preference === value}
                  className={`flex flex-col items-center gap-0.5 py-1.5 rounded-md text-[11px] ${
                    preference === value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  <Icon size={14} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <MenuItem icon={User} onClick={() => { setOpen(false); navigate('/profile') }}>Profile & password</MenuItem>
          {user?.role === 'admin' && (
            <MenuItem icon={Users} onClick={() => { setOpen(false); navigate('/settings') }}>Users & access</MenuItem>
          )}
          <MenuItem icon={LogOut} onClick={() => { logout(); navigate('/login') }}>Sign out</MenuItem>
        </div>
      )}
    </div>
  )
}

function MenuItem({ icon: Icon, children, onClick }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex items-center gap-2.5 w-full h-8 px-2.5 rounded-md text-[13px] text-ink hover:bg-subtle"
    >
      <Icon size={15} className="text-muted" aria-hidden="true" />
      {children}
    </button>
  )
}
