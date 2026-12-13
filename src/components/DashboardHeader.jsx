import { Building2, Download, Layers } from 'lucide-react'
import Dropdown from './Dropdown'
import DateRangePicker from './DateRangePicker'
import TopBar from './TopBar'
import { Button } from './ui'
import { useInsights } from '../contexts/InsightsContext'

// The top bar with the dashboard filters. Page-specific buttons go in children.
export default function DashboardHeader({ title, children }) {
  const {
    clients,
    clientsLoading,
    selectedClient,
    selectedClientId,
    setSelectedClientId,
    platform,
    setPlatform,
    platformOptions,
    dateRange,
    setDateRange,
  } = useInsights()

  return (
    <TopBar title={title} subtitle={selectedClient?.name}>
      {clients.length > 1 && (
        <Dropdown
          icon={Building2}
          label={clientsLoading ? 'Loading clients...' : 'Choose a client'}
          options={clients}
          onSelect={setSelectedClientId}
          selectedValue={selectedClientId}
          disabled={clientsLoading}
        />
      )}
      <Dropdown
        icon={Layers}
        label="Platform"
        options={platformOptions}
        onSelect={setPlatform}
        selectedValue={platform}
        disabled={!selectedClientId}
      />
      <DateRangePicker value={dateRange} onDateRangeChange={setDateRange} />
      {children}
    </TopBar>
  )
}

export function DownloadButton({ onClick, busy, label = 'Export', title }) {
  return (
    <Button variant="secondary" icon={Download} onClick={onClick} busy={busy} title={title}>
      {busy ? 'Preparing...' : label}
    </Button>
  )
}
