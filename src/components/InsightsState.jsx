import { useNavigate } from 'react-router-dom'
import { Building2, CalendarX2, CircleAlert, Plug, RefreshCw } from 'lucide-react'
import { Button, Card, EmptyState, Skeleton } from './ui'
import { useInsights } from '../contexts/InsightsContext'
import { useAuth } from '../contexts/AuthContext'

// Shows loading, error and "pick a client" states for the dashboard pages.
// Renders children only when there is data to show.
export default function InsightsState({ children }) {
  const { clientsError, clientsLoading, clients, selectedClientId, insights, loading, error, reload } = useInsights()
  const { isStaff } = useAuth()
  const navigate = useNavigate()
  // Only staff can add clients and accounts, so only they get the button.
  const manage = (label) => (isStaff ? <Button onClick={() => navigate('/clients')}>{label}</Button> : null)

  const message = (icon, title, body, action) => (
    <Card padded={false}>
      <EmptyState icon={icon} title={title} action={action}>{body}</EmptyState>
    </Card>
  )

  if (clientsError) return message(CircleAlert, "Couldn't load your clients", clientsError)
  if (!selectedClientId) {
    if (clientsLoading) return <LoadingSkeleton />
    if (clients.length === 0) {
      return isStaff
        ? message(Building2, 'No clients yet', 'Add a client and link their ad accounts to see their results here.', manage('Add a client'))
        : message(Building2, 'Nothing to show yet', "Your account isn't linked to a client yet. Ask your account manager.")
    }
    return message(Building2, 'Choose a client', 'Pick a client from the menu above to see their ad results.')
  }
  if (loading && !insights) return <LoadingSkeleton />
  if (error) {
    return message(
      CircleAlert,
      "Couldn't load the numbers",
      error,
      <Button variant="secondary" icon={RefreshCw} onClick={reload}>Try again</Button>,
    )
  }
  if (!insights) return null
  if (insights.connected_platforms.length === 0) {
    return isStaff
      ? message(Plug, 'No ad accounts linked', "Link this client's ad accounts, then sync them to pull in their results.", manage('Link ad accounts'))
      : message(Plug, 'Nothing to show yet', 'No ad accounts are connected for this client yet.')
  }
  if (insights.daily.length === 0) {
    return message(
      CalendarX2,
      'No results in these dates',
      "No ads ran in this period, or they haven't been synced yet. Try a different date range.",
    )
  }
  // Keep showing the previous numbers, dimmed, while new ones load.
  return <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>{children}</div>
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="bg-surface rounded-xl shadow-card p-4 space-y-3">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
      <div className="bg-surface rounded-xl shadow-card p-5 space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  )
}
