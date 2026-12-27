import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { getOrganizerEvents } from '../../api/events'
import { useAuth } from '../../context/useAuth'
import DashboardTab from './DashboardTab'
import EventsTab from './EventsTab'
import OrganizerNavbar from './OrganizerNavbar'
import type { OrganizerTab } from './OrganizerNavbar'
import { summarizeOrganizerEvents } from './dashboardSummary'

function PlaceholderPanel({
  title,
  message,
}: {
  title: string
  message: string
}) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <div className="mt-6 rounded-box border border-base-200 bg-base-100 p-10 text-center shadow-sm">
        <p className="text-base-content/60">{message}</p>
      </div>
    </div>
  )
}

const TAB_PARAM = 'tab'

function organizerTabFromParam(value: string | null): OrganizerTab {
  return value === 'events' || value === 'profile' ? value : 'dashboard'
}

/**
 * Organizer shell at /organizer. Dashboard / Events / Profile are local
 * tabs kept in the `?tab=` query param (no param = dashboard) so the
 * selected tab survives a refresh; the dashboard summarises the
 * organizer's events from GET /api/events/, whose per-event counts the
 * backend annotates.
 */
export default function OrganizerPage() {
  const { logout, getAccessToken } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = organizerTabFromParam(searchParams.get(TAB_PARAM))
  const [loggingOut, setLoggingOut] = useState(false)

  const handleTabChange = (tab: OrganizerTab) => {
    const next = new URLSearchParams(searchParams)
    if (tab === 'dashboard') {
      next.delete(TAB_PARAM)
    } else {
      next.set(TAB_PARAM, tab)
    }
    setSearchParams(next)
  }

  const token = getAccessToken()

  const eventsQuery = useQuery({
    queryKey: ['organizer-events', token],
    queryFn: () => getOrganizerEvents(token as string),
    enabled: token !== null,
  })

  const summary = useMemo(
    () =>
      eventsQuery.data
        ? summarizeOrganizerEvents(eventsQuery.data)
        : undefined,
    [eventsQuery.data],
  )

  const handleLogout = async () => {
    setLoggingOut(true)
    await logout()
    toast.success('Logged out')
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-base-200">
      <OrganizerNavbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === 'dashboard' && (
          <div
            role="tabpanel"
            id="organizer-panel-dashboard"
            aria-labelledby="organizer-tab-dashboard"
          >
            <DashboardTab
              summary={summary}
              isLoading={eventsQuery.isLoading}
              error={eventsQuery.error}
              onRetry={() => void eventsQuery.refetch()}
            />
          </div>
        )}

        {activeTab === 'events' && (
          <div
            role="tabpanel"
            id="organizer-panel-events"
            aria-labelledby="organizer-tab-events"
          >
            <EventsTab
              events={eventsQuery.data}
              isLoading={eventsQuery.isLoading}
              error={eventsQuery.error}
              onRetry={() => void eventsQuery.refetch()}
              token={token}
            />
          </div>
        )}

        {activeTab === 'profile' && (
          <div
            role="tabpanel"
            id="organizer-panel-profile"
            aria-labelledby="organizer-tab-profile"
          >
            <PlaceholderPanel
              title="Profile"
              message="Your profile settings will appear here. Coming soon."
            />
          </div>
        )}
      </main>
    </div>
  )
}
