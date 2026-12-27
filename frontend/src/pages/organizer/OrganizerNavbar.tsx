import { CalendarDays, LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Button from '../../components/ui/Button'

export type OrganizerTab = 'dashboard' | 'events' | 'profile'

interface TabItem {
  id: OrganizerTab
  label: string
  icon: LucideIcon
}

/**
 * Local tabs only — plain buttons, but switching updates `?tab=` in
 * `OrganizerPage` so the selected tab survives a refresh.
 */
const tabs: TabItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'events', label: 'Events', icon: CalendarDays },
  { id: 'profile', label: 'Profile', icon: UserRound },
]

interface OrganizerNavbarProps {
  activeTab: OrganizerTab
  onTabChange: (tab: OrganizerTab) => void
  onLogout: () => void
  loggingOut: boolean
}

export default function OrganizerNavbar({
  activeTab,
  onTabChange,
  onLogout,
  loggingOut,
}: OrganizerNavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-base-200 bg-base-100/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <span className="text-lg font-bold tracking-tight">YaadChitra</span>

        <nav
          aria-label="Organizer"
          role="tablist"
          className="order-3 flex w-full items-center gap-1 sm:order-2 sm:ml-4 sm:w-auto"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`organizer-tab-${id}`}
                aria-selected={isActive}
                aria-controls={`organizer-panel-${id}`}
                onClick={() => onTabChange(id)}
                className={[
                  'btn btn-sm border-0',
                  isActive
                    ? 'bg-primary text-primary-content'
                    : 'bg-transparent text-base-content/70 hover:bg-base-200 hover:text-base-content',
                ].join(' ')}
              >
                <Icon size={16} aria-hidden />
                {label}
              </button>
            )
          })}
        </nav>

        <div className="order-2 ml-auto sm:order-3">
          <Button variant="ghost" size="sm" onClick={onLogout} loading={loggingOut}>
            <LogOut size={16} aria-hidden />
            Log out
          </Button>
        </div>
      </div>
    </header>
  )
}
