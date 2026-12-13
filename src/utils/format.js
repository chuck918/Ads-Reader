import { parseDateKey } from './insights'

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const decimalFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const currencyFormats = new Map()

function currencyFormat(currency) {
  const code = /^[A-Z]{3}$/.test(currency ?? '') ? currency : 'USD'
  if (!currencyFormats.has(code)) {
    currencyFormats.set(code, new Intl.NumberFormat('en-US', { style: 'currency', currency: code }))
  }
  return currencyFormats.get(code)
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)

export const formatNumber = (value) => numberFormat.format(value ?? 0)
// Conversions can be fractional (e.g. Google Ads attribution).
export const formatDecimal = (value) => decimalFormat.format(value ?? 0)
export const formatCurrency = (value, currency = 'USD') => currencyFormat(currency).format(value ?? 0)
export const formatPercent = (value) => `${(value ?? 0).toFixed(1)}%`

// Ratios are null when they can't be computed (e.g. cost per conversion with no conversions).
export const formatRatio = (value, format) => (isNumber(value) ? format(value) : '—')
export const formatRoas = (value) => formatRatio(value, (v) => `${v.toFixed(2)}x`)

// Metrics where a decrease is good news.
const LOWER_IS_BETTER = new Set(['cpc', 'cpm', 'cpa'])

// { text: '+12%', tone: 'good' | 'bad' | 'neutral' }, or null when there is nothing to compare.
export function describeChange(key, change) {
  if (!isNumber(change)) return null
  const rounded = Math.round(change)
  if (rounded === 0) return { text: '0%', tone: 'neutral' }
  // Spend going up or down is neither good nor bad on its own.
  const neutral = key === 'spend' || key === 'impressions'
  const good = LOWER_IS_BETTER.has(key) ? rounded < 0 : rounded > 0
  return { text: `${rounded > 0 ? '+' : ''}${rounded}%`, tone: neutral ? 'neutral' : good ? 'good' : 'bad' }
}

// 'YYYY-MM-DD' -> 'Jan 5' (or 'Jan 5, 2026' with withYear)
export function formatDateKey(key, withYear = false) {
  return parseDateKey(key).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear && { year: 'numeric' }),
  })
}

// 'YYYY-MM' or 'YYYY-MM-DD' -> 'November 2026'
export function formatMonth(key) {
  const [y, m] = String(key).split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

// ISO timestamp -> 'Dec 13, 2026, 4:48 PM'
export function formatTimestamp(value) {
  if (!value) return '—'
  // The backend stores UTC without an offset; read it as UTC.
  const date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
}

// Joins parts into a file name that is safe on every OS.
export function safeFileName(...parts) {
  return parts
    .filter(Boolean)
    .map((part) => String(part).trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, ''))
    .filter(Boolean)
    .join('_')
}

export function errorMessage(error, fallback = 'Something went wrong') {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string') return detail
  // FastAPI validation errors: [{ loc: ['body', 'email'], msg: '...' }]
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map((d) => {
        const field = Array.isArray(d?.loc) ? d.loc.filter((part) => part !== 'body').join('.') : ''
        return field ? `${field}: ${d?.msg}` : d?.msg
      })
      .filter(Boolean)
      .join('; ')
  }
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.'
  if (error?.message) return error.message
  return fallback
}
