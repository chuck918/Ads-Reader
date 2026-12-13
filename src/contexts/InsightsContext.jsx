import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { getPageInsights, getPages } from '../services/pages'
import { defaultDateRange } from '../utils/insights'
import { errorMessage } from '../utils/format'

// Instagram shows reach only; the backend reports no other Instagram metrics yet.
// eslint-disable-next-line react-refresh/only-export-components
export const PLATFORM_OPTIONS = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
]

const InsightsContext = createContext(null)

// Holds the dashboard filters and the insights fetched for them. It sits above
// the routes, so Home, Overview and Analytics share one fetch.
export function InsightsProvider({ children }) {
  const { isAuthenticated } = useAuth()

  const [pages, setPages] = useState([])
  const [pagesLoading, setPagesLoading] = useState(false)
  const [pagesError, setPagesError] = useState(null)

  const [selectedPageId, setSelectedPageId] = useState(null)
  const [platform, setPlatform] = useState(PLATFORM_OPTIONS[0].value)
  const [dateRange, setDateRange] = useState(() => defaultDateRange())

  const [insights, setInsights] = useState(null) // { totals, rows, available }
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Load the page list after sign-in; clear everything on sign-out.
  useEffect(() => {
    if (!isAuthenticated) {
      setPages([])
      setPagesError(null)
      setSelectedPageId(null)
      setInsights(null)
      setError(null)
      return
    }

    let cancelled = false
    setPagesLoading(true)
    setPagesError(null)
    getPages()
      .then((result) => !cancelled && setPages(result))
      .catch((err) => !cancelled && setPagesError(errorMessage(err, 'Could not load your pages')))
      .finally(() => !cancelled && setPagesLoading(false))

    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  const selectedPage = useMemo(
    () => pages.find((page) => page.id === selectedPageId) ?? null,
    [pages, selectedPageId],
  )

  // Instagram is offered only for pages linked to an Instagram account (or when the backend doesn't say).
  const instagramAvailable = selectedPage?.hasInstagram !== false
  const activePlatform = platform === 'instagram' && !instagramAvailable ? 'facebook' : platform
  const platformOptions = useMemo(
    () =>
      PLATFORM_OPTIONS.map((option) =>
        option.value === 'instagram' && !instagramAvailable
          ? { ...option, label: 'Instagram (no linked account)', disabled: true }
          : option,
      ),
    [instagramAvailable],
  )

  // Fetch insights whenever the page, platform or date range changes.
  useEffect(() => {
    if (!selectedPageId) {
      setInsights(null)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    getPageInsights(selectedPageId, activePlatform, dateRange.since, dateRange.until)
      .then((result) => !cancelled && setInsights(result))
      .catch((err) => {
        if (cancelled) return
        setInsights(null)
        setError(errorMessage(err, 'Could not load insights'))
      })
      .finally(() => !cancelled && setLoading(false))

    return () => {
      cancelled = true
    }
  }, [selectedPageId, activePlatform, dateRange.since, dateRange.until, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  const value = useMemo(
    () => ({
      pages,
      pagesLoading,
      pagesError,
      selectedPage,
      selectedPageId,
      setSelectedPageId,
      platform: activePlatform,
      platformOptions,
      setPlatform,
      dateRange,
      setDateRange,
      insights,
      loading,
      error,
      reload,
    }),
    [pages, pagesLoading, pagesError, selectedPage, selectedPageId, activePlatform, platformOptions, dateRange, insights, loading, error, reload],
  )

  return <InsightsContext.Provider value={value}>{children}</InsightsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useInsights() {
  const context = useContext(InsightsContext)
  if (!context) {
    throw new Error('useInsights must be used within InsightsProvider')
  }
  return context
}
