import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import LoadingIndicator from '../components/LoadingIndicator'

export default function DashboardLayout() {
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar />
      <main className="flex-1 min-w-0">
        {/* Keeps the sidebar on screen while a page loads. */}
        <Suspense fallback={<LoadingIndicator message="Loading..." className="h-[70vh]" />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
