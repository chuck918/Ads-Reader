import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { normalizeOption } from '../utils/options'

// options may be strings, { value, label, disabled? } or { id, name }.
// onSelect receives the option's value (the id for { id, name } options).
// icon: optional lucide icon shown before the label. Long lists get a search box.
export default function Dropdown({ label, options = [], onSelect, selectedValue, disabled = false, icon: Icon, align = 'right' }) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef(null)
  const items = options.map(normalizeOption).filter(Boolean)
  const searchable = items.length > 7
  const visible = query ? items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase())) : items

  useEffect(() => {
    if (!isOpen) {
      setQuery('')
      return undefined
    }
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !ref.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [isOpen])

  const handleSelect = (item) => {
    if (item.disabled) return
    onSelect?.(item.value)
    setIsOpen(false)
  }

  const selected = items.find((item) => item.value === selectedValue)

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="h-9 inline-flex items-center gap-2 pl-3 pr-2.5 rounded-lg border border-line bg-surface text-sm text-ink shadow-sm whitespace-nowrap max-w-[260px] hover:bg-subtle disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {Icon && <Icon size={15} className="text-muted shrink-0" aria-hidden="true" />}
        <span className={`truncate ${selected ? '' : 'text-muted'}`}>{selected?.label ?? label}</span>
        <ChevronDown size={15} className={`text-faint shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {isOpen && (
        <div className={`absolute top-full mt-1.5 z-50 w-64 rounded-xl bg-surface shadow-pop p-1.5 ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {searchable && (
            <div className="relative mb-1.5">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                aria-label="Search options"
                className="w-full h-8 pl-8 pr-2 rounded-md bg-subtle text-sm text-ink placeholder:text-faint focus:outline-none"
              />
            </div>
          )}
          <ul role="listbox" aria-label={label} className="max-h-72 overflow-y-auto">
            {visible.length === 0 && <li className="px-2.5 py-2 text-sm text-muted">No matches</li>}
            {visible.map((item) => {
              const isSelected = item.value === selectedValue
              return (
                <li key={String(item.value)} role="option" aria-selected={isSelected} aria-disabled={item.disabled}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    disabled={item.disabled}
                    className={`w-full flex items-center gap-2 text-left h-8 px-2.5 rounded-md text-[13px] ${
                      item.disabled ? 'text-faint cursor-not-allowed' : 'text-ink hover:bg-subtle'
                    }`}
                  >
                    <span className="flex-1 truncate">{item.label}</span>
                    {isSelected && <Check size={15} className="text-accent shrink-0" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
