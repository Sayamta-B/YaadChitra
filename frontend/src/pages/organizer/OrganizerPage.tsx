import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { getOrganizerEvents } from '../../api/events'
import { useAuth } from '../../context/useAuth'
import DashboardTab from './DashboardTab'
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

/**
 * Organizer shell at /organizer. Dashboard / Events / Profile are local
 * tabs (no routing yet); the dashboard summarises the organizer's events
 * from GET /api/events/, whose per-event counts the backend annotates.
 */
export default function OrganizerPage() {
  const { logout, getAccessToken } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<OrganizerTab>('dashboard')
  const [loggingOut, setLoggingOut] = useState(false)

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
        onTabChange={setActiveTab}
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
            <PlaceholderPanel
              title="Events"
              message="Your events will appear here. Event management is coming soon."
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
