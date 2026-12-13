import axios from 'axios'

export const TOKEN_KEY = 'access_token'
// Fired when the backend rejects the saved token, so AuthContext can sign the user out.
export const UNAUTHORIZED_EVENT = 'auth:unauthorized'

const baseURL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

const api = axios.create({
  baseURL,
  // The backend can take a while to wake up after being idle.
  timeout: 30000,
})

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

// Saves (or clears, when token is falsy) the token and the Authorization header together.
export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage can be unavailable (private mode); the header still works for this session.
  }
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`
  else delete api.defaults.headers.common.Authorization
}

const stored = getStoredToken()
if (stored) api.defaults.headers.common.Authorization = `Bearer ${stored}`

api.interceptors.request.use((config) => {
  if (!baseURL) {
    throw new Error('The backend URL is not configured. Set VITE_API_URL (see .env.example).')
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/admin/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      setAuthToken(null)
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(error)
  },
)

export default api
