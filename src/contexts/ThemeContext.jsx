import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const THEME_KEY = 'theme' // 'light' | 'dark' | 'system'
const ThemeContext = createContext(null)
const media = () => window.matchMedia?.('(prefers-color-scheme: dark)')

function loadPreference() {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

// Light, dark, or following the device. index.html applies the saved theme before
// React loads, so the page never flashes the wrong colors.
export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(loadPreference)
  const [systemDark, setSystemDark] = useState(() => Boolean(media()?.matches))

  useEffect(() => {
    const query = media()
    if (!query) return undefined
    const onChange = (event) => setSystemDark(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const theme = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const setPreference = useCallback((value) => {
    setPreferenceState(value)
    try {
      if (value === 'system') localStorage.removeItem(THEME_KEY)
      else localStorage.setItem(THEME_KEY, value)
    } catch {
      // Storage unavailable; the choice lasts for this visit.
    }
  }, [])

  const value = useMemo(() => ({ theme, preference, setPreference }), [theme, preference, setPreference])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
