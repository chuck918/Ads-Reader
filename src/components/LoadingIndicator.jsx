import { LoaderCircle } from 'lucide-react'

export default function LoadingIndicator({ message = 'Loading...', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-2 py-10 text-sm text-muted ${className}`} role="status">
      <LoaderCircle size={16} className="animate-spin text-accent" aria-hidden="true" />
      {message}
    </div>
  )
}
