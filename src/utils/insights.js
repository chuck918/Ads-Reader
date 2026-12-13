// Turns the backend's insights payload into per-day rows and totals.

// Dashboard field -> Meta metric name returned by the backend, per platform.
export const METRICS = {
  reach: 'page_impressions_unique',
  engagement: 'page_post_engagements',
  views: 'page_media_view',
  spend: 'total_spend',
}

// The backend notes that only daily `reach` currently works for Instagram.
export const INSTAGRAM_METRICS = {
  reach: 'reach',
}

export const FIELDS = Object.keys(METRICS)

const fieldByMetric = (metrics) =>
  Object.fromEntries(Object.entries(metrics).map(([field, metric]) => [metric, field]))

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

export function defaultDateRange(days = 30, today = new Date()) {
  const start = new Date(today)
  start.setDate(start.getDate() - days)
  return { since: toDateKey(start), until: toDateKey(today) }
}

const emptyRow = (date) => ({ date, reach: 0, engagement: 0, views: 0, spend: 0 })

// rawData is Meta's insights `data` array: [{ name, values: [{ value, end_time }] }].
// Returns one row per day, oldest first.
export function aggregateByDate(rawData, metrics = METRICS) {
  const lookup = fieldByMetric(metrics)
  const byDate = new Map()
  for (const metric of Array.isArray(rawData) ? rawData : []) {
    const field = lookup[metric?.name]
    if (!field || !Array.isArray(metric.values)) continue
    for (const point of metric.values) {
      const date = toDateKey(point?.end_time)
      if (!date) continue
      const row = byDate.get(date) ?? emptyRow(date)
      row[field] += toNumber(point.value)
      byDate.set(date, row)
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}

export const sumField = (rows, field) => rows.reduce((total, row) => total + row[field], 0)

// Prefer the backend's totals; fall back to summing the daily rows.
// Fields the platform doesn't report stay 0.
export function buildTotals(apiTotals, rows, metrics = METRICS) {
  const totals = Object.fromEntries(FIELDS.map((field) => [field, 0]))
  for (const [field, metric] of Object.entries(metrics)) {
    totals[field] = metric in (apiTotals ?? {}) ? toNumber(apiTotals[metric]) : sumField(rows, field)
  }
  return totals
}

// Finds the Meta-style metric list ([{ name, values: [...] }]) wherever the backend put it.
export function findMetricSeries(payload) {
  const candidates = [payload?.raw_data?.data, payload?.raw_data, payload?.data?.data, payload?.data, payload]
  return candidates.find((c) => Array.isArray(c) && c.some((m) => Array.isArray(m?.values))) ?? []
}

// Reads backend totals shaped [{ metric_name, total_value }] into { [metric_name]: number }.
export function findTotals(payload) {
  const totals = {}
  for (const item of Array.isArray(payload?.data) ? payload.data : []) {
    if (item?.metric_name != null && 'total_value' in item) totals[item.metric_name] = toNumber(item.total_value)
  }
  return totals
}

export const engagementRate = (engagement, reach) => (reach > 0 ? (engagement / reach) * 100 : 0)

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Average reach and engagement per weekday, Monday first.
export function weekdayAverages(rows) {
  const buckets = WEEKDAYS.map((day) => ({ day, reach: 0, engagement: 0, count: 0 }))
  for (const row of rows) {
    const bucket = buckets[parseDateKey(row.date).getDay()]
    bucket.reach += row.reach
    bucket.engagement += row.engagement
    bucket.count += 1
  }
  const ordered = [...buckets.slice(1), buckets[0]]
  return ordered.map(({ day, reach, engagement, count }) => ({
    day,
    reach: count ? reach / count : 0,
    engagement: count ? engagement / count : 0,
  }))
}

export function topDays(rows, field, limit = 5) {
  return [...rows].sort((a, b) => b[field] - a[field]).slice(0, limit)
}
