import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { Alert, Button, Field, inputClass } from '../../components/ui'
import AuthShell from './AuthShell'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    // login() never throws; it reports failures in its result.
    const result = await login(email.trim(), password)
    setIsLoading(false)
    if (result.success) navigate('/')
    else setError(result.message || 'Sign-in failed')
  }

  return (
    <AuthShell title="Sign in" subtitle="Welcome back. Sign in to see your clients' ad results and reports.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert status={error && { type: 'error', text: error }} />
        <Field label="Email" htmlFor="email">
          <input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            className={`${inputClass} h-10`}
            placeholder="you@company.com"
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              className={`${inputClass} h-10 pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-md flex items-center justify-center text-faint hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        <Button type="submit" busy={isLoading} icon={LogIn} className="w-full h-10">
          {isLoading ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
      <div className="mt-6 flex justify-between text-[13px]">
        <Link to="/forgot-password" className="text-muted hover:text-ink">Forgot password?</Link>
        <Link to="/signup" className="text-muted hover:text-ink">Need an account?</Link>
      </div>
    </AuthShell>
  )
}
