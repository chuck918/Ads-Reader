import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { getStoredToken, setAuthToken, UNAUTHORIZED_EVENT } from '../services/api'
import { errorMessage } from '../utils/format'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // { id, email, name, role: 'admin' | 'manager' | 'client', client_ids }
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Check the saved token with the backend once, on startup.
  useEffect(() => {
    let cancelled = false

    const loadUser = async () => {
      if (!getStoredToken()) {
        setLoading(false)
        return
      }
      try {
        const { data } = await api.get('/auth/me')
        if (!cancelled) setUser(data)
      } catch (error) {
        // 401 is handled by the API interceptor; also drop the token on 403 (deactivated account).
        if (error.response?.status === 403) setAuthToken(null)
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadUser()
    return () => {
      cancelled = true
    }
  }, [])

  // Sign out whenever the backend rejects the token mid-session.
  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password })
      if (!data?.access_token) return { success: false, message: 'The server did not return a login token.' }
      setAuthToken(data.access_token)
      setUser(data.user)
      return { success: true }
    } catch (error) {
      return { success: false, message: errorMessage(error, 'Login failed') }
    }
  }, [])

  const logout = useCallback(() => {
    setAuthToken(null)
    setUser(null)
  }, [])

  const value = useMemo(() => {
    const role = user?.role ?? null
    return {
      user,
      isAuthenticated: Boolean(user),
      loading,
      role,
      isAdmin: role === 'admin',
      // Admins and managers: manage clients and review reports.
      isStaff: role === 'admin' || role === 'manager',
      login,
      logout,
    }
  }, [user, loading, login, logout])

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
