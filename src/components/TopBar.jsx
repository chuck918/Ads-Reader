import { Menu } from 'lucide-react'
import { useSidebar } from '../contexts/SidebarContext'

// The bar at the top of every signed-in page: title on the left, filters and buttons on the right.
export default function TopBar({ title, subtitle, children }) {
  const { setMobileOpen } = useSidebar()

  return (
    <header className="sticky top-0 z-30 bg-canvas/85 backdrop-blur border-b border-line">
      <div className="min-h-14 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 sm:px-6 py-2.5">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="h-8 w-8 -ml-1 rounded-lg flex items-center justify-center text-muted hover:bg-subtle lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
        <div className="min-w-0 mr-auto">
          <h1 className="text-[15px] font-semibold text-ink truncate">{title}</h1>
          {subtitle && <p className="text-xs text-muted truncate">{subtitle}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  )
}

// The page body below the top bar, with consistent spacing and width.
export function PageBody({ children, width = 'max-w-[1400px]', className = '' }) {
  return <div className={`px-4 sm:px-6 py-6 mx-auto w-full ${width} ${className}`}>{children}</div>
}
