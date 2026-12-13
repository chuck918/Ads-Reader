import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import AuthShell from './AuthShell'

// Accounts and passwords are managed by administrators: there is no self-service
// sign-up or password reset.
export default function AccountHelp({ title, children }) {
  return (
    <AuthShell title={title}>
      <div className="text-sm text-muted space-y-3 leading-relaxed">{children}</div>
      <Link to="/login" className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent hover:underline">
        <ArrowLeft size={14} aria-hidden="true" />
        Back to sign in
      </Link>
    </AuthShell>
  )
}
