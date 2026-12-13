import { describe, expect, it } from 'vitest'
import {
  aggregateByDate,
  buildTotals,
  defaultDateRange,
  engagementRate,
  topDays,
  weekdayAverages,
  findMetricSeries,
  findTotals,
  INSTAGRAM_METRICS,
} from './insights'
import { errorMessage, formatDateKey, safeFileName } from './format'
import { normalizeOption } from './options'

// Local-time timestamps, so the tests pass in any time zone.
const at = (y, m, d, h = 7) => new Date(y, m - 1, d, h).toISOString()

const rawData = [
  {
    name: 'page_impressions_unique',
    values: [
      { value: 100, end_time: at(2026, 1, 2) },
      { value: 50, end_time: at(2026, 1, 1) },
    ],
  },
  {
    name: 'page_post_engagements',
    values: [
      { value: 10, end_time: at(2026, 1, 1) },
      { value: '20', end_time: at(2026, 1, 2) },
    ],
  },
  { name: 'page_media_view', values: [{ value: 300, end_time: at(2026, 1, 2) }] },
  { name: 'some_unknown_metric', values: [{ value: 999, end_time: at(2026, 1, 1) }] },
  { name: 'page_media_view', values: [{ value: { nested: true }, end_time: 'not a date' }] },
]

describe('aggregateByDate', () => {
  it('merges metrics into one row per day, oldest first', () => {
    expect(aggregateByDate(rawData)).toEqual([
      { date: '2026-01-01', reach: 50, engagement: 10, views: 0, spend: 0 },
      { date: '2026-01-02', reach: 100, engagement: 20, views: 300, spend: 0 },
    ])
  })

  it('tolerates missing or malformed input', () => {
    expect(aggregateByDate(null)).toEqual([])
    expect(aggregateByDate([{ name: 'page_media_view' }])).toEqual([])
  })
})

describe('buildTotals', () => {
  const rows = aggregateByDate(rawData)

  it('prefers backend totals and sums rows for the rest', () => {
    expect(buildTotals({ page_impressions_unique: 120 }, rows)).toEqual({
      reach: 120,
      engagement: 30,
      views: 300,
      spend: 0,
    })
  })
})

describe('analytics helpers', () => {
  const rows = aggregateByDate(rawData)

  it('computes engagement rate safely', () => {
    expect(engagementRate(25, 100)).toBe(25)
    expect(engagementRate(5, 0)).toBe(0)
  })

  it('averages by weekday, Monday first', () => {
    const result = weekdayAverages(rows)
    expect(result.map((d) => d.day)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    // 2026-01-01 is a Thursday, 2026-01-02 a Friday.
    expect(result.find((d) => d.day === 'Thu')).toEqual({ day: 'Thu', reach: 50, engagement: 10 })
    expect(result.find((d) => d.day === 'Mon')).toEqual({ day: 'Mon', reach: 0, engagement: 0 })
  })

  it('ranks top days without mutating the input', () => {
    expect(topDays(rows, 'reach', 1)[0].date).toBe('2026-01-02')
    expect(rows[0].date).toBe('2026-01-01')
  })

  it('builds a 30-day default range in local dates', () => {
    expect(defaultDateRange(30, new Date(2026, 2, 15))).toEqual({ since: '2026-02-13', until: '2026-03-15' })
  })
})

describe('format and options', () => {
  it('formats date keys', () => {
    expect(formatDateKey('2026-01-05')).toBe('Jan 5')
    expect(formatDateKey('2026-01-05', true)).toBe('Jan 5, 2026')
  })

  it('builds safe file names', () => {
    expect(safeFileName('Dashboard', 'Bel-Ice / Main', undefined, '2026-01-01')).toBe(
      'Dashboard_Bel-Ice-Main_2026-01-01',
    )
  })

  it('normalizes every option shape the dropdown accepts', () => {
    expect(normalizeOption('Facebook')).toEqual({ value: 'Facebook', label: 'Facebook', disabled: false })
    expect(normalizeOption({ id: 7, name: 'Page' })).toEqual({ value: 7, label: 'Page', disabled: false })
    expect(normalizeOption({ value: 'ig', label: 'Instagram', disabled: true })).toEqual({
      value: 'ig',
      label: 'Instagram',
      disabled: true,
    })
  })
})

describe('backend payload parsing', () => {
  const series = [{ name: 'reach', values: [{ value: 5, end_time: at(2026, 1, 3) }] }]

  it('finds the metric list in every shape the backend may use', () => {
    expect(findMetricSeries({ raw_data: { data: series } })).toBe(series)
    expect(findMetricSeries({ data: series })).toBe(series)
    expect(findMetricSeries({ data: { data: series } })).toBe(series)
    expect(findMetricSeries(series)).toBe(series)
    expect(findMetricSeries({ data: [{ metric_name: 'x', total_value: 1 }] })).toEqual([])
    expect(findMetricSeries(null)).toEqual([])
  })

  it('reads totals only from { metric_name, total_value } items', () => {
    expect(findTotals({ data: [{ metric_name: 'a', total_value: '7' }, { name: 'b' }] })).toEqual({ a: 7 })
    expect(findTotals({ data: series })).toEqual({})
  })

  it('maps Instagram reach and leaves other fields at zero', () => {
    const rows = aggregateByDate(series, INSTAGRAM_METRICS)
    expect(rows).toEqual([{ date: '2026-01-03', reach: 5, engagement: 0, views: 0, spend: 0 }])
    expect(buildTotals({}, rows, INSTAGRAM_METRICS)).toEqual({ reach: 5, engagement: 0, views: 0, spend: 0 })
  })
})

describe('errorMessage', () => {
  it('uses string details, FastAPI validation lists, then the error message', () => {
    expect(errorMessage({ response: { data: { detail: 'Invalid credentials' } } })).toBe('Invalid credentials')
    expect(
      errorMessage({
        response: { data: { detail: [{ loc: ['body', 'email'], msg: 'value is not a valid email address' }] } },
      }),
    ).toBe('email: value is not a valid email address')
    expect(errorMessage({ message: 'Network Error' })).toBe('Network Error')
    expect(errorMessage(null, 'Fallback')).toBe('Fallback')
  })
})
