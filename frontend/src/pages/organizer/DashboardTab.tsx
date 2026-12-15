import {
  CalendarClock,
  CalendarDays,
  Hourglass,
  Image as ImageIcon,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Button from '../../components/ui/Button'
import { rootErrorFrom } from '../../utils/errors'
import type { DashboardSummary } from './dashboardSummary'

interface StatCard {
  label: string
  value: number
  icon: LucideIcon
}

function buildStatCards(summary: DashboardSummary): StatCard[] {
  return [
    { label: 'Total events', value: summary.totalEvents, icon: CalendarDays },
    { label: 'Upcoming events', value: summary.upcomingEvents, icon: CalendarClock },
    { label: 'Total uploads', value: summary.totalUploads, icon: ImageIcon },
    { label: 'Total guests', value: summary.totalGuests, icon: Users },
    { label: 'Pending approvals', value: summary.pendingUploads, icon: Hourglass },
  ]
}

interface DashboardTabProps {
  summary: DashboardSummary | undefined
  isLoading: boolean
  error: unknown
  onRetry: () => void
}

export default function DashboardTab({
  summary,
  isLoading,
  error,
  onRetry,
}: DashboardTabProps) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-base-content/60">
        A summary of your events, uploads, and guests.
      </p>

      {isLoading ? (
        <div
          className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          aria-label="Loading summary"
        >
          {Array.from({ length: 5 }, (_, i) => (
            <div
              key={i}
              className="skeleton h-28 w-full rounded-box bg-base-200"
              aria-hidden
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6" role="alert">
          <div className="alert alert-error">
            <span>
              {rootErrorFrom(error) ??
                'Could not load your dashboard summary. Please try again.'}
            </span>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        </div>
      ) : summary ? (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {buildStatCards(summary).map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="stat rounded-box border border-base-200 bg-base-100 shadow-sm"
              >
                <div className="stat-figure text-primary">
                  <Icon size={28} aria-hidden />
                </div>
                <div className="stat-title text-base-content/60">{label}</div>
                <div className="stat-value text-primary">{value}</div>
              </div>
            ))}
          </div>

          {summary.totalEvents === 0 && (
            <p className="mt-6 text-base-content/60">
              You don&apos;t have any events yet. When you create one, its
              uploads and guests will be counted here.
            </p>
          )}
        </>
      ) : null}
    </div>
  )
}
