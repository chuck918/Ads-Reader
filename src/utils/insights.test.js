import { describe, expect, it } from 'vitest'
import { defaultDateRange, fillDays, previousMonthKey, ratio, sumField, topDays, weekdayAverages } from './insights'
import {
  describeChange,
  errorMessage,
  formatCurrency,
  formatDateKey,
  formatMonth,
  formatRatio,
  formatRoas,
  formatTimestamp,
  safeFileName,
} from './format'
import { normalizeOption } from './options'

// The backend's daily rows. 2026-01-01 is a Thursday, 2026-01-02 a Friday.
const rows = [
  { date: '2026-01-01', spend: 10, clicks: 4, conversions: 1 },
  { date: '2026-01-02', spend: 30, clicks: 8, conversions: 3 },
]

describe('daily row helpers', () => {
  it('sums fields and computes ratios safely', () => {
    expect(sumField(rows, 'spend')).toBe(40)
    expect(ratio(1, 4, 100)).toBe(25)
    expect(ratio(5, 0)).toBeNull()
  })

  it('fills days without data with zeros', () => {
    const filled = fillDays(rows, '2025-12-31', '2026-01-02', ['spend', 'clicks'])
    expect(filled.map((r) => r.date)).toEqual(['2025-12-31', '2026-01-01', '2026-01-02'])
    expect(filled[0]).toEqual({ date: '2025-12-31', spend: 0, clicks: 0 })
    expect(filled[2]).toBe(rows[1])
  })

  it('averages by weekday, Monday first', () => {
    const result = weekdayAverages(rows, ['clicks', 'conversions'])
    expect(result.map((d) => d.day)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(result.find((d) => d.day === 'Thu')).toEqual({ day: 'Thu', clicks: 4, conversions: 1 })
    expect(result.find((d) => d.day === 'Mon')).toEqual({ day: 'Mon', clicks: 0, conversions: 0 })
  })

  it('ranks top days without mutating the input', () => {
    expect(topDays(rows, 'conversions', 1)[0].date).toBe('2026-01-02')
    expect(rows[0].date).toBe('2026-01-01')
  })

  it('defaults to the 30 days up to yesterday, in local dates', () => {
    expect(defaultDateRange(30, new Date(2026, 2, 15))).toEqual({ since: '2026-02-13', until: '2026-03-14' })
  })

  it('finds last month, across a year boundary too', () => {
    expect(previousMonthKey(new Date(2026, 11, 13))).toBe('2026-11')
    expect(previousMonthKey(new Date(2026, 0, 5))).toBe('2025-12')
  })
})

describe('format', () => {
  it('formats dates, months and timestamps', () => {
    expect(formatDateKey('2026-01-05')).toBe('Jan 5')
    expect(formatDateKey('2026-01-05', true)).toBe('Jan 5, 2026')
    expect(formatMonth('2026-11-01')).toBe('November 2026')
    expect(formatTimestamp(null)).toBe('—')
    expect(formatTimestamp('not a date')).toBe('—')
  })

  it("formats money in the client's currency, falling back to USD", () => {
    expect(formatCurrency(1234.5, 'USD')).toBe('$1,234.50')
    expect(formatCurrency(10, 'EUR')).toBe('€10.00')
    expect(formatCurrency(10, 'bad')).toBe('$10.00')
  })

  it('shows a dash for ratios that could not be computed', () => {
    expect(formatRatio(null, (v) => `${v}`)).toBe('—')
    expect(formatRoas(2.6345)).toBe('2.63x')
    expect(formatRoas(null)).toBe('—')
  })

  it('colors changes by whether they are good news', () => {
    expect(describeChange('clicks', 12.4)).toEqual({ text: '+12%', tone: 'good' })
    expect(describeChange('cpa', 12.4)).toEqual({ text: '+12%', tone: 'bad' })
    expect(describeChange('cpa', -20)).toEqual({ text: '-20%', tone: 'good' })
    expect(describeChange('spend', 50)).toEqual({ text: '+50%', tone: 'neutral' })
    expect(describeChange('ctr', 0.2)).toEqual({ text: '0%', tone: 'neutral' })
    expect(describeChange('ctr', null)).toBeNull()
  })

  it('builds safe file names', () => {
    expect(safeFileName('Dashboard', 'Bel-Ice / Main', undefined, '2026-01-01')).toBe(
      'Dashboard_Bel-Ice-Main_2026-01-01',
    )
  })

  it('normalizes every option shape the dropdown accepts', () => {
    expect(normalizeOption('Facebook')).toEqual({ value: 'Facebook', label: 'Facebook', disabled: false })
    expect(normalizeOption({ id: 7, name: 'Client' })).toEqual({ value: 7, label: 'Client', disabled: false })
    expect(normalizeOption({ value: 'meta', label: 'Meta', disabled: true })).toEqual({
      value: 'meta',
      label: 'Meta',
      disabled: true,
    })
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
