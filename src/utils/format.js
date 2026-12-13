import { parseDateKey } from './insights'

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const currencyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export const formatNumber = (value) => numberFormat.format(value ?? 0)
export const formatCurrency = (value) => currencyFormat.format(value ?? 0)
export const formatPercent = (value) => `${(value ?? 0).toFixed(1)}%`

// 'YYYY-MM-DD' -> 'Jan 5' (or 'Jan 5, 2026' with withYear)
export function formatDateKey(key, withYear = false) {
  return parseDateKey(key).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear && { year: 'numeric' }),
  })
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
