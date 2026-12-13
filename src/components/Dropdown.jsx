import { useEffect, useRef, useState } from 'react'
import { normalizeOption } from '../utils/options'

// options may be strings, { value, label, disabled? } or { id, name }.
// onSelect receives the option's value (the id for { id, name } options).
export default function Dropdown({ label, options = [], onSelect, selectedValue, disabled = false }) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)
  const items = options.map(normalizeOption).filter(Boolean)

  useEffect(() => {
    if (!isOpen) return undefined

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setIsOpen(false)
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('click', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  const handleSelect = (item) => {
    if (item.disabled) return
    onSelect?.(item.value)
    setIsOpen(false)
  }

  const selectedLabel = items.find((item) => item.value === selectedValue)?.label ?? label

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="flex items-center gap-2 py-2 px-4 bg-white border border-gray-300 rounded cursor-pointer text-sm text-gray-800 transition-all font-medium whitespace-nowrap hover:bg-gray-50 hover:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {selectedLabel}
        <span className="material-symbols-outlined text-xl">arrow_drop_down</span>
      </button>
      {isOpen && (
        <ul
          role="listbox"
          className="absolute bg-white min-w-[180px] max-h-80 overflow-y-auto shadow-lg z-10 rounded top-full right-0 mt-1 py-1"
        >
          {items.length === 0 && <li className="px-4 py-3 text-sm text-gray-500">No options</li>}
          {items.map((item) => {
            const isSelected = item.value === selectedValue
            return (
              <li key={String(item.value)} role="option" aria-selected={isSelected} aria-disabled={item.disabled}>
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  disabled={item.disabled}
                  className={`w-full text-left px-4 py-3 text-sm transition-colors ${
                    item.disabled
                      ? 'text-gray-400 cursor-not-allowed'
                      : isSelected
                        ? 'bg-green-50 text-primary font-semibold'
                        : 'text-gray-800 hover:bg-gray-100 hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
