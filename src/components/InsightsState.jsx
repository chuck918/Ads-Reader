import LoadingIndicator from './LoadingIndicator'
import { useInsights } from '../contexts/InsightsContext'

// Shows loading, error and "pick a page" states for the insights pages.
// Renders children only when there is data to show.
export default function InsightsState({ children }) {
  const { pagesError, pagesLoading, pages, selectedPageId, insights, loading, error, reload } = useInsights()

  if (pagesError) return <Message title="Couldn't load your pages" body={pagesError} />
  if (!selectedPageId) {
    if (pagesLoading) return <Centered><LoadingIndicator message="Loading your pages..." /></Centered>
    if (pages.length === 0) {
      return <Message title="No pages yet" body="No Facebook pages are connected to this account." />
    }
    return <Message title="Choose a page" body="Pick a page from the Page Selector above to see its insights." />
  }
  if (loading) return <Centered><LoadingIndicator message="Fetching insights..." /></Centered>
  if (error) {
    return (
      <Message title="Couldn't load insights" body={error}>
        <button
          type="button"
          onClick={reload}
          className="mt-4 bg-gray-900 text-white text-sm font-medium py-2 px-4 rounded-lg hover:bg-gray-800"
        >
          Try again
        </button>
      </Message>
    )
  }
  if (!insights || insights.rows.length === 0) {
    return <Message title="No data for this period" body="Try a different date range." />
  }
  return children
}

function Centered({ children }) {
  return <div className="h-[60vh] flex items-center justify-center">{children}</div>
}

function Message({ title, body, children }) {
  return (
    <Centered>
      <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md text-center">
        <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
        <p className="mt-2 text-sm text-gray-600">{body}</p>
        {children}
      </div>
    </Centered>
  )
}
