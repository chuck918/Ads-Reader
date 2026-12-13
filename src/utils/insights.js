// Date helpers and calculations on the backend's daily metric rows.
// A row is { date: 'YYYY-MM-DD', spend, impressions, clicks, conversions, conversion_value, ... }.

export function toNumber(value) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

const pad = (n) => String(n).padStart(2, '0')

// Local calendar date as YYYY-MM-DD (sortable, and what the backend expects).
export function toDateKey(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number)
  return new Date(y, m - 1, d)
}

// The last `days` days up to yesterday: today's numbers are still incomplete.
export function defaultDateRange(days = 30, today = new Date()) {
  const end = new Date(today)
  end.setDate(end.getDate() - 1)
  const start = new Date(end)
  start.setDate(start.getDate() - (days - 1))
  return { since: toDateKey(start), until: toDateKey(end) }
}

// Quick ranges for the date picker. Rolling ranges end yesterday: today's numbers are incomplete.
export const DATE_PRESETS = [
  { id: 'last_7', label: 'Last 7 days' },
  { id: 'last_14', label: 'Last 14 days' },
  { id: 'last_30', label: 'Last 30 days' },
  { id: 'last_90', label: 'Last 90 days' },
  { id: 'this_month', label: 'This month' },
  { id: 'last_month', label: 'Last month' },
  { id: 'last_3_months', label: 'Last 3 months' },
  { id: 'this_year', label: 'Year to date' },
]

export function presetRange(id, today = new Date()) {
  const y = today.getFullYear()
  const m = today.getMonth()
  const yesterday = new Date(y, m, today.getDate() - 1)
  const range = (start, end) => {
    const since = toDateKey(start)
    const until = toDateKey(end)
    // On the 1st, "this month" has no finished days yet; show today alone.
    return since > until ? { since, until: since } : { since, until }
  }
  switch (id) {
    case 'last_7':
      return defaultDateRange(7, today)
    case 'last_14':
      return defaultDateRange(14, today)
    case 'last_90':
      return defaultDateRange(90, today)
    case 'this_month':
      return range(new Date(y, m, 1), yesterday)
    case 'last_month':
      return range(new Date(y, m - 1, 1), new Date(y, m, 0))
    case 'last_3_months':
      return range(new Date(y, m - 3, 1), new Date(y, m, 0))
    case 'this_year':
      return range(new Date(y, 0, 1), yesterday)
    default:
      return defaultDateRange(30, today)
  }
}

// 'YYYY-MM' of the month before `today`: the month reports are usually made for.
export function previousMonthKey(today = new Date()) {
  const d = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

// Fills days without data with zeros, so charts show gaps as zero instead of skipping them.
export function fillDays(rows, since, until, fields) {
  const byDate = new Map(rows.map((row) => [row.date, row]))
  const out = []
  for (let d = parseDateKey(since); toDateKey(d) <= until; d.setDate(d.getDate() + 1)) {
    const key = toDateKey(d)
    out.push(byDate.get(key) ?? { date: key, ...Object.fromEntries(fields.map((f) => [f, 0])) })
  }
  return out
}

export const sumField = (rows, field) => rows.reduce((total, row) => total + toNumber(row[field]), 0)

// a / b * scale, or null when b is 0.
export const ratio = (a, b, scale = 1) => (b ? (a / b) * scale : null)

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Average of each field per weekday, Monday first.
export function weekdayAverages(rows, fields) {
  const buckets = WEEKDAYS.map((day) => ({ day, count: 0, sums: Object.fromEntries(fields.map((f) => [f, 0])) }))
  for (const row of rows) {
    const bucket = buckets[parseDateKey(row.date).getDay()]
    bucket.count += 1
    for (const field of fields) bucket.sums[field] += toNumber(row[field])
  }
  const ordered = [...buckets.slice(1), buckets[0]]
  return ordered.map(({ day, count, sums }) => ({
    day,
    ...Object.fromEntries(fields.map((f) => [f, count ? sums[f] / count : 0])),
  }))
}

export function topDays(rows, field, limit = 5) {
  return [...rows].sort((a, b) => toNumber(b[field]) - toNumber(a[field])).slice(0, limit)
}
