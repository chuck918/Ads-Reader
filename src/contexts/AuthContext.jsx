import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { getStoredToken, setAuthToken, UNAUTHORIZED_EVENT } from '../services/api'
import { errorMessage } from '../utils/format'

const AuthContext = createContext(null)

const SIGN_IN_ENDPOINTS = [
  { url: '/admin/login', role: 'admin' },
  { url: '/api/signin', role: 'client' },
]
// Responses that mean "not an account here" rather than a server or network failure.
const REJECTED_CREDENTIALS = [400, 401, 403, 404]

const ROLE_KEY = 'auth_role'

function loadRole() {
  try {
    return localStorage.getItem(ROLE_KEY)
  } catch {
    return null
  }
}

function saveRole(role) {
  try {
    if (role) localStorage.setItem(ROLE_KEY, role)
    else localStorage.removeItem(ROLE_KEY)
  } catch {
    // Storage unavailable; the role only lasts for this session.
  }
}

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState(loadRole)

  // Check the saved token with the backend once, on startup.
  useEffect(() => {
    let cancelled = false

    const validateToken = async () => {
      if (!getStoredToken()) {
        setLoading(false)
        return
      }
      try {
        const { data } = await api.get('/auth/validate-token')
        if (cancelled) return
        // The endpoint returns the user's details; use their role if it is included.
        const serverRole = data?.role ?? data?.user?.role
        if (typeof serverRole === 'string') {
          const normalized = serverRole.toLowerCase() === 'admin' ? 'admin' : 'client'
          saveRole(normalized)
          setRole(normalized)
        }
        setIsAuthenticated(true)
      } catch (error) {
        // 401 is handled by the API interceptor; also drop the token on 403.
        if (error.response?.status === 403) setAuthToken(null)
        if (!cancelled) setIsAuthenticated(false)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    validateToken()
    return () => {
      cancelled = true
    }
  }, [])

  // Sign out whenever the backend rejects the token mid-session.
  useEffect(() => {
    const handleUnauthorized = () => setIsAuthenticated(false)
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  // Admins sign in at /admin/login; users created in Settings sign in at /api/signin.
  // Try the admin endpoint first, then the client one if the credentials were rejected there.
  const login = useCallback(async (email, password) => {
    let lastError = null
    for (const { url, role } of SIGN_IN_ENDPOINTS) {
      try {
        const { data } = await api.post(url, { email, password })
        const token = data?.access_token ?? data?.token
        if (!token) return { success: false, message: 'The server did not return a login token.' }
        setAuthToken(token)
        saveRole(role)
        setRole(role)
        setIsAuthenticated(true)
        return { success: true }
      } catch (error) {
        lastError = error
        if (!REJECTED_CREDENTIALS.includes(error.response?.status)) break
      }
    }
    return { success: false, message: errorMessage(lastError, 'Login failed') }
  }, [])

  const logout = useCallback(() => {
    setAuthToken(null)
    saveRole(null)
    setRole(null)
    setIsAuthenticated(false)
  }, [])

  const value = useMemo(
    () => ({
      isAuthenticated,
      loading,
      role,
      // Unknown role (e.g. signed in before roles were tracked) still shows admin
      // tools; the backend enforces who may actually use them.
      isAdmin: role !== 'client',
      login,
      logout,
    }),
    [isAuthenticated, loading, role, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
