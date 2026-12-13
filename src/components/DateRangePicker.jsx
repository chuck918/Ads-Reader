import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { DATE_PRESETS, parseDateKey, presetRange, toDateKey } from '../utils/insights'
import { formatDateKey } from '../utils/format'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

// value: { since, until } as 'YYYY-MM-DD'. Quick ranges on the left, two months on the right.
export default function DateRangePicker({ value, onDateRangeChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState({ since: value?.since ?? null, until: value?.until ?? null })
  const [hovered, setHovered] = useState(null)
  // The left calendar shows the month before the range ends, since the data is historical.
  const [month, setMonth] = useState(() => startOfMonthBefore(value?.until))
  const ref = useRef(null)

  // Opening starts from the applied range; closing without Apply discards changes.
  useEffect(() => {
    if (!isOpen) return undefined
    setDraft({ since: value?.since ?? null, until: value?.until ?? null })
    setMonth(startOfMonthBefore(value?.until))
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !ref.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [isOpen, value?.since, value?.until])

  const apply = (range) => {
    onDateRangeChange?.(range)
    setIsOpen(false)
  }

  const pick = (key) => {
    if (!draft.since || draft.until) setDraft({ since: key, until: null })
    else if (key < draft.since) setDraft({ since: key, until: draft.since })
    else setDraft({ since: draft.since, until: key })
  }

  const activePreset = DATE_PRESETS.find((p) => {
    const r = presetRange(p.id)
    return r.since === value?.since && r.until === value?.until
  })
  const label = value?.since
    ? activePreset?.label ?? `${formatDateKey(value.since, !sameYear(value))} – ${formatDateKey(value.until, true)}`
    : 'Choose dates'

  const today = toDateKey(new Date())
  const second = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  // While choosing the end date, preview the range under the pointer.
  const rangeEnd = draft.until ?? (draft.since && hovered && hovered > draft.since ? hovered : null)

  const renderMonth = (first) => {
    const offset = (first.getDay() + 6) % 7 // Monday first
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))]
    return (
      <div className="w-[232px]">
        <p className="text-center text-[13px] font-medium text-ink mb-2">
          {first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </p>
        <div className="grid grid-cols-7 text-center text-[11px] text-faint mb-1">
          {WEEKDAYS.map((d) => (
            <span key={d} className="h-7 leading-7">{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5">
          {cells.map((date, i) => {
            if (!date) return <span key={`e${i}`} />
            const key = toDateKey(date)
            const isEdge = key === draft.since || key === rangeEnd
            const inRange = draft.since && rangeEnd && key > draft.since && key < rangeEnd
            const future = key > today
            return (
              <button
                key={key}
                type="button"
                disabled={future}
                onClick={() => pick(key)}
                onMouseEnter={() => setHovered(key)}
                aria-pressed={isEdge}
                aria-label={formatDateKey(key, true)}
                className={`h-8 text-[13px] tabular-nums transition-colors ${
                  isEdge
                    ? 'bg-accent text-accent-ink rounded-md font-medium'
                    : inRange
                      ? 'bg-accent-soft text-ink'
                      : future
                        ? 'text-faint/60 cursor-not-allowed'
                        : 'text-ink rounded-md hover:bg-subtle'
                } ${key === today && !isEdge ? 'font-semibold underline decoration-accent decoration-2 underline-offset-4' : ''}`}
              >
                {date.getDate()}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="h-9 inline-flex items-center gap-2 px-3 rounded-lg border border-line bg-surface text-sm text-ink shadow-sm whitespace-nowrap hover:bg-subtle"
      >
        <CalendarDays size={15} className="text-muted" aria-hidden="true" />
        {label}
      </button>

      {isOpen && (
        <div role="dialog" aria-label="Choose a date range" className="absolute right-0 top-full mt-1.5 z-50 rounded-xl bg-surface shadow-pop flex flex-col sm:flex-row max-w-[calc(100vw-2rem)]">
          <div className="sm:w-40 p-2 border-b sm:border-b-0 sm:border-r border-line flex sm:flex-col gap-0.5 overflow-x-auto">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => apply(presetRange(preset.id))}
                className={`text-left h-8 px-2.5 rounded-md text-[13px] whitespace-nowrap ${
                  activePreset?.id === preset.id ? 'bg-accent-soft text-accent font-medium' : 'text-ink hover:bg-subtle'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="p-4">
            <div className="flex items-start gap-6 relative" onMouseLeave={() => setHovered(null)}>
              <button
                type="button"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                className="absolute left-0 -top-1 h-7 w-7 rounded-md flex items-center justify-center text-muted hover:bg-subtle"
                aria-label="Previous month"
              >
                <ChevronLeft size={16} />
              </button>
              {renderMonth(month)}
              <div className="hidden md:block">{renderMonth(second)}</div>
              <button
                type="button"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                className="absolute right-0 -top-1 h-7 w-7 rounded-md flex items-center justify-center text-muted hover:bg-subtle"
                aria-label="Next month"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-line">
              <span className="text-[13px] text-muted tabular-nums">
                {draft.since ? `${formatDateKey(draft.since, true)} – ${draft.until ? formatDateKey(draft.until, true) : '…'}` : 'Pick a start date'}
              </span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setIsOpen(false)} className="h-8 px-3 rounded-lg text-[13px] text-muted hover:bg-subtle">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!draft.since || !draft.until}
                  onClick={() => apply(draft)}
                  className="h-8 px-3 rounded-lg text-[13px] font-medium bg-accent text-accent-ink hover:bg-accent/90 disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function startOfMonthBefore(key) {
  const end = key ? parseDateKey(key) : new Date()
  return new Date(end.getFullYear(), end.getMonth() - 1, 1)
}

const sameYear = (range) => range.since.slice(0, 4) === range.until.slice(0, 4)
