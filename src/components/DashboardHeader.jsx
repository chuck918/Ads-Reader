import Dropdown from './Dropdown'
import DateRangePicker from './DateRangePicker'
import { useSidebar } from '../contexts/SidebarContext'
import { useInsights } from '../contexts/InsightsContext'

// The fixed top bar with the dashboard filters. Page-specific buttons go in children.
export default function DashboardHeader({ children }) {
  const { toggleSidebar, sidebarClosed, isMobile } = useSidebar()
  const {
    pages,
    pagesLoading,
    selectedPageId,
    setSelectedPageId,
    platform,
    setPlatform,
    platformOptions,
    dateRange,
    setDateRange,
  } = useInsights()

  const position = isMobile
    ? 'left-0 w-full'
    : sidebarClosed
      ? 'left-[100px] w-[calc(100%-100px)]'
      : 'left-[260px] w-[calc(100%-260px)]'

  return (
    <div
      className={`fixed top-0 ${position} h-[60px] bg-transparent backdrop-blur-sm flex items-center justify-between md:justify-end gap-2 px-4 shadow-md z-[2000] transition-all duration-300`}
    >
      <button
        type="button"
        onClick={toggleSidebar}
        className="bg-transparent border-none p-2 rounded text-gray-800 hover:bg-gray-100 cursor-pointer md:hidden"
        aria-label="Toggle sidebar"
      >
        <span className="material-symbols-outlined text-2xl">menu</span>
      </button>

      <div className="flex items-center gap-2 overflow-x-auto md:overflow-visible">
        <Dropdown
          label={pagesLoading ? 'Loading pages...' : 'Page Selector'}
          options={pages}
          onSelect={setSelectedPageId}
          selectedValue={selectedPageId}
          disabled={pagesLoading}
        />
        <Dropdown label="Platform" options={platformOptions} onSelect={setPlatform} selectedValue={platform} />
        <DateRangePicker value={dateRange} onDateRangeChange={setDateRange} />
        {children}
      </div>
    </div>
  )
}

export function DownloadButton({ onClick, busy, label = 'Download', title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      title={title}
      className="font-bold text-white bg-blue-600 py-2 px-4 rounded-lg cursor-pointer hover:bg-blue-700 flex justify-center items-center gap-2 whitespace-nowrap disabled:opacity-60 disabled:cursor-wait"
    >
      <span className="material-symbols-outlined text-lg">download</span>
      <span>{busy ? 'Preparing...' : label}</span>
    </button>
  )
}
