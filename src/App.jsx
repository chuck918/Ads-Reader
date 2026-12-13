import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { SidebarProvider } from './contexts/SidebarContext'
import { InsightsProvider } from './contexts/InsightsContext'
import { ThemeProvider } from './contexts/ThemeContext'
import LoadingIndicator from './components/LoadingIndicator'
import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'
import ForgotPassword from './pages/auth/ForgotPassword'
import DashboardLayout from './layouts/DashboardLayout'

// Pages load on first visit, so the share page doesn't download the dashboards' chart libraries.
const Home = lazy(() => import('./pages/dashboard/Home'))
const Overview = lazy(() => import('./pages/dashboard/Overview'))
const Analytics = lazy(() => import('./pages/dashboard/Analytics'))
const Profile = lazy(() => import('./pages/dashboard/Profile'))
const Settings = lazy(() => import('./pages/dashboard/Settings'))
const Reports = lazy(() => import('./pages/reports/Reports'))
const ReportDetail = lazy(() => import('./pages/reports/ReportDetail'))
const SharedReport = lazy(() => import('./pages/reports/SharedReport'))
const Clients = lazy(() => import('./pages/clients/Clients'))
const Portfolio = lazy(() => import('./pages/portfolio/Portfolio'))
const Benchmarks = lazy(() => import('./pages/benchmarks/Benchmarks'))

const FullScreenLoading = () => <LoadingIndicator message="Loading..." className="h-screen" />

// Staff start on the all-clients overview; clients on their own dashboard.
function LandingRedirect() {
  const { isStaff } = useAuth()
  return <Navigate to={isStaff ? '/portfolio' : '/home'} replace />
}

// staffOnly: admins and managers; adminOnly: admins. Others go to their landing page.
function PrivateRoute({ children, staffOnly = false, adminOnly = false }) {
  const { isAuthenticated, loading, isStaff, isAdmin } = useAuth()
  if (loading) return <FullScreenLoading />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if ((staffOnly && !isStaff) || (adminOnly && !isAdmin)) return <LandingRedirect />
  return children
}

function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <FullScreenLoading />
  return isAuthenticated ? <LandingRedirect /> : children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
      <Route path="/reset-password" element={<Navigate to="/forgot-password" replace />} />
      {/* Report share links work whether or not someone is signed in. */}
      <Route path="/reports/shared/:token" element={<SharedReport />} />

      <Route path="/" element={<PrivateRoute><SidebarProvider><DashboardLayout /></SidebarProvider></PrivateRoute>}>
        <Route index element={<LandingRedirect />} />
        <Route path="portfolio" element={<PrivateRoute staffOnly><Portfolio /></PrivateRoute>} />
        <Route path="home" element={<Home />} />
        <Route path="overview" element={<Overview />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="reports" element={<Reports />} />
        <Route path="reports/:reportId" element={<ReportDetail />} />
        <Route path="benchmarks" element={<PrivateRoute staffOnly><Benchmarks /></PrivateRoute>} />
        <Route path="clients" element={<PrivateRoute staffOnly><Clients /></PrivateRoute>} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<PrivateRoute adminOnly><Settings /></PrivateRoute>} />
        <Route path="*" element={<LandingRedirect />} />
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <InsightsProvider>
            <Suspense fallback={<FullScreenLoading />}>
              <AppRoutes />
            </Suspense>
          </InsightsProvider>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  )
}

export default App
