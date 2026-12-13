// The app's building blocks. Colors come from the theme tokens (tailwind.config.js),
// so everything here works in light and dark mode.
import { ArrowDownRight, ArrowUpRight, CircleAlert, CircleCheck, Info, LoaderCircle, Minus, TriangleAlert } from 'lucide-react'

export const inputClass =
  'w-full h-9 px-3 rounded-lg border border-line bg-surface text-ink placeholder:text-faint shadow-sm transition-colors hover:border-faint/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-subtle disabled:text-muted disabled:cursor-not-allowed'

// eslint-disable-next-line react-refresh/only-export-components -- shared class names, not state
export const textareaClass = inputClass.replace('h-9 ', 'py-2 leading-relaxed ')

export function Field({ label, htmlFor, hint, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-[13px] font-medium text-ink mb-1.5">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function Select({ className = '', children, ...props }) {
  return (
    <select {...props} className={`${inputClass} pr-8 appearance-none bg-no-repeat bg-[right_0.6rem_center] bg-[length:14px] ${className}`} style={{ backgroundImage: CHEVRON }}>
      {children}
    </select>
  )
}

const CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238e8f88' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m7 15 5 5 5-5'/%3E%3Cpath d='m7 9 5-5 5 5'/%3E%3C/svg%3E\")"

export function Checkbox({ label, description, className = '', ...props }) {
  return (
    <label className={`flex items-start gap-2.5 text-sm cursor-pointer ${className}`}>
      <input type="checkbox" {...props} className="mt-0.5 h-4 w-4 rounded border-line accent-[rgb(var(--accent))]" />
      <span>
        <span className="text-ink">{label}</span>
        {description && <span className="block text-xs text-muted mt-0.5">{description}</span>}
      </span>
    </label>
  )
}

const BUTTON_VARIANTS = {
  primary: 'bg-accent text-accent-ink hover:bg-accent/90 shadow-sm',
  secondary: 'bg-surface text-ink border border-line hover:bg-subtle shadow-sm',
  ghost: 'text-muted hover:text-ink hover:bg-subtle',
  danger: 'bg-surface text-negative border border-line hover:bg-negative-soft hover:border-negative/30 shadow-sm',
}
const BUTTON_SIZES = {
  sm: 'h-8 px-2.5 text-[13px] gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  icon: 'h-8 w-8 justify-center',
}

// icon: a lucide icon component.
export function Button({ variant = 'primary', size = 'md', busy = false, icon: Icon, children, className = '', type = 'button', ...props }) {
  const iconSize = size === 'md' ? 16 : 15
  return (
    <button
      type={type}
      disabled={busy || props.disabled}
      {...props}
      className={`inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors disabled:opacity-50 ${
        busy ? 'cursor-wait' : 'disabled:cursor-not-allowed'
      } ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
    >
      {busy ? (
        <LoaderCircle size={iconSize} className="animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon size={iconSize} strokeWidth={2} aria-hidden="true" />
      )}
      {children}
    </button>
  )
}

const ALERT_STYLES = {
  error: { box: 'bg-negative-soft text-negative', Icon: CircleAlert },
  success: { box: 'bg-positive-soft text-positive', Icon: CircleCheck },
  warning: { box: 'bg-warning-soft text-warning', Icon: TriangleAlert },
  info: { box: 'bg-info-soft text-info', Icon: Info },
}

// status: { type: 'success' | 'error' | 'warning' | 'info', text } or null
export function Alert({ status, className = '', children }) {
  if (!status?.text && !children) return null
  const { box, Icon } = ALERT_STYLES[status?.type] ?? ALERT_STYLES.info
  return (
    <div role={status?.type === 'error' ? 'alert' : 'status'} className={`flex gap-2.5 p-3 rounded-lg text-sm ${box} ${className}`}>
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{status?.text ?? children}</div>
    </div>
  )
}

export function Card({ title, description, actions, children, className = '', padded = true }) {
  return (
    <section className={`bg-surface rounded-xl shadow-card ${padded ? 'p-5' : ''} ${className}`}>
      {(title || actions) && (
        <header className={`flex flex-wrap items-start justify-between gap-3 ${padded ? 'mb-4' : 'px-5 pt-5 pb-4'}`}>
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
            {description && <p className="text-[13px] text-muted mt-0.5">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

const BADGE_TONES = {
  gray: 'bg-subtle text-muted',
  green: 'bg-positive-soft text-positive',
  blue: 'bg-info-soft text-info',
  amber: 'bg-warning-soft text-warning',
  red: 'bg-negative-soft text-negative',
  accent: 'bg-accent-soft text-accent',
}

export function Badge({ tone = 'gray', children, dot = false }) {
  return (
    <span className={`inline-flex items-center gap-1.5 h-5 px-2 rounded-full text-xs font-medium whitespace-nowrap ${BADGE_TONES[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  )
}

// eslint-disable-next-line react-refresh/only-export-components -- shared lookup, not state
export const STATUS_TONES = { draft: 'amber', approved: 'blue', sent: 'green' }

// A change such as '+12%', colored by whether it is good news. change: from describeChange().
export function Change({ change, className = '' }) {
  if (!change) return <span className={`text-faint ${className}`}>—</span>
  const tone = { good: 'text-positive', bad: 'text-negative', neutral: 'text-muted' }[change.tone]
  const Icon = change.text.startsWith('+') ? ArrowUpRight : change.text.startsWith('-') ? ArrowDownRight : Minus
  return (
    <span className={`inline-flex items-center gap-0.5 tabular-nums font-medium ${tone} ${className}`}>
      <Icon size={13} strokeWidth={2.25} aria-hidden="true" />
      {change.text.replace(/^[+-]/, '')}
    </span>
  )
}

// A centered message for empty and error states. icon: a lucide icon component.
export function EmptyState({ icon: Icon, title, children, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center text-center py-14 px-6 ${className}`}>
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-subtle text-muted flex items-center justify-center mb-4">
          <Icon size={20} aria-hidden="true" />
        </div>
      )}
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      {children && <div className="mt-1.5 text-sm text-muted max-w-sm">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

// Grey blocks shown while content loads.
export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-md bg-subtle ${className}`} aria-hidden="true" />
}

// A table with consistent styling. columns: [{ key, label, align: 'left' | 'right', render?, sortable? }]
// sort: { key, dir: 'asc' | 'desc' } and onSort(key) make sortable headers.
export function DataTable({ columns, rows, rowKey, sort, onSort, onRowClick, empty, dense = false, footer }) {
  const pad = dense ? 'py-2' : 'py-2.5'
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line">
            {columns.map((col) => {
              const right = col.align === 'right'
              const active = sort?.key === col.key
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`${pad} px-3 first:pl-5 last:pr-5 text-xs font-medium text-muted whitespace-nowrap ${right ? 'text-right' : 'text-left'}`}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-ink ${active ? 'text-ink' : ''} ${right ? 'flex-row-reverse' : ''}`}
                    >
                      {col.label}
                      <span className="text-[10px] w-2">{active ? (sort.dir === 'asc' ? '↑' : '↓') : ''}</span>
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && empty && (
            <tr>
              <td colSpan={columns.length} className="px-5 py-10 text-center text-muted">{empty}</td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr
              key={rowKey ? rowKey(row) : i}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-line last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-subtle/60' : ''}`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`${pad} px-3 first:pl-5 last:pr-5 ${col.align === 'right' ? 'text-right tabular-nums' : 'text-left'} ${col.className ?? ''}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot>
            <tr className="border-t border-line bg-subtle/50 font-medium">
              {columns.map((col) => (
                <td key={col.key} className={`${pad} px-3 first:pl-5 last:pr-5 ${col.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                  {footer[col.key]}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

// Two or more choices shown side by side. options: [{ value, label }]
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex p-0.5 rounded-lg bg-subtle border border-line">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-7 px-2.5 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors ${
            value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
