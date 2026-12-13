import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { getClientMetrics, listClients } from '../services/clients'
import { defaultDateRange } from '../utils/insights'
import { errorMessage } from '../utils/format'

const ALL_PLATFORMS = 'all'
const CLIENT_KEY = 'selected_client'

function loadClientId() {
  try {
    const value = Number(localStorage.getItem(CLIENT_KEY))
    return Number.isInteger(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

function saveClientId(clientId) {
  try {
    if (clientId) localStorage.setItem(CLIENT_KEY, String(clientId))
    else localStorage.removeItem(CLIENT_KEY)
  } catch {
    // Storage unavailable; the choice only lasts for this session.
  }
}

const InsightsContext = createContext(null)

// Holds the dashboard filters (client, platform, dates) and the metrics fetched for
// them. It sits above the routes, so Dashboard, Overview and Analytics share one fetch.
export function InsightsProvider({ children }) {
  const { isAuthenticated } = useAuth()

  const [clients, setClients] = useState([])
  const [clientsLoading, setClientsLoading] = useState(false)
  const [clientsError, setClientsError] = useState(null)
  const [clientsKey, setClientsKey] = useState(0)

  const [selectedClientId, setSelectedClientIdState] = useState(loadClientId)
  const [platform, setPlatform] = useState(ALL_PLATFORMS)
  const [dateRange, setDateRange] = useState(() => defaultDateRange())

  const [insights, setInsights] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const setSelectedClientId = useCallback((clientId) => {
    setSelectedClientIdState(clientId)
    setPlatform(ALL_PLATFORMS)
    saveClientId(clientId)
  }, [])

  // Load the client list after sign-in; clear everything on sign-out.
  useEffect(() => {
    if (!isAuthenticated) {
      setClients([])
      setClientsError(null)
      setInsights(null)
      setError(null)
      return
    }

    let cancelled = false
    setClientsLoading(true)
    setClientsError(null)
    listClients()
      .then((result) => {
        if (cancelled) return
        setClients(result)
        // Keep the saved choice if it is still visible; pick the only client automatically.
        setSelectedClientIdState((current) => {
          if (result.some((c) => c.id === current)) return current
          return result.length === 1 ? result[0].id : null
        })
      })
      .catch((err) => !cancelled && setClientsError(errorMessage(err, 'Could not load your clients')))
      .finally(() => !cancelled && setClientsLoading(false))

    return () => {
      cancelled = true
    }
  }, [isAuthenticated, clientsKey])

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === selectedClientId) ?? null,
    [clients, selectedClientId],
  )
  const activeClientId = selectedClient?.id ?? null

  // Fetch metrics whenever the client, platform or date range changes.
  useEffect(() => {
    if (!activeClientId) {
      setInsights(null)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    getClientMetrics(activeClientId, {
      since: dateRange.since,
      until: dateRange.until,
      platform: platform === ALL_PLATFORMS ? null : platform,
    })
      .then((result) => !cancelled && setInsights(result))
      .catch((err) => {
        if (cancelled) return
        setInsights(null)
        setError(errorMessage(err, 'Could not load the numbers'))
      })
      .finally(() => !cancelled && setLoading(false))

    return () => {
      cancelled = true
    }
  }, [activeClientId, platform, dateRange.since, dateRange.until, reloadKey])

  // Only the platforms this client has ad accounts on.
  const connected = insights?.connected_platforms
  const platformOptions = useMemo(
    () => [
      { value: ALL_PLATFORMS, label: 'All platforms' },
      ...(connected ?? []).map((p) => ({ value: p.platform, label: p.label })),
    ],
    [connected],
  )

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])
  const reloadClients = useCallback(() => setClientsKey((key) => key + 1), [])

  const value = useMemo(
    () => ({
      clients,
      clientsLoading,
      clientsError,
      reloadClients,
      selectedClient,
      selectedClientId: activeClientId,
      setSelectedClientId,
      platform,
      platformLabel: platformOptions.find((o) => o.value === platform)?.label ?? 'All platforms',
      platformOptions,
      setPlatform,
      dateRange,
      setDateRange,
      currency: insights?.client?.currency ?? selectedClient?.currency ?? 'USD',
      insights,
      loading,
      error,
      reload,
    }),
    [
      clients,
      clientsLoading,
      clientsError,
      reloadClients,
      selectedClient,
      activeClientId,
      setSelectedClientId,
      platform,
      platformOptions,
      dateRange,
      insights,
      loading,
      error,
      reload,
    ],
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
