import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import {
  CalendarDays,
  Hourglass,
  Images,
  Plus,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { createOrganizerEvent } from '../../api/events'
import { resolveMediaUrl } from '../../api/client'
import Button from '../../components/ui/Button'
import { formatEventDate } from '../../utils/date'
import { rootErrorFrom } from '../../utils/errors'
import type { CreateEventPayload, OrganizerEvent } from '../../types/event'
import CreateEventModal from './CreateEventModal'

interface EventsTabProps {
  events: OrganizerEvent[] | undefined
  isLoading: boolean
  error: unknown
  onRetry: () => void
  token: string | null
}

function EventCard({ event }: { event: OrganizerEvent }) {
  const coverUrl = resolveMediaUrl(event.cover_image)

  return (
    <article className="overflow-hidden rounded-3xl bg-base-100 shadow-sm">
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={event.title}
          className="aspect-[16/9] w-full object-cover"
        />
      ) : (
        <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-amber-200 via-rose-200 to-orange-100">
          <Images className="size-10 text-base-content/30" aria-hidden />
        </div>
      )}

      <div className="p-5">
        <h3 className="font-semibold">{event.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-base-content/60">
          <CalendarDays size={16} aria-hidden />
          {formatEventDate(event.start_datetime)}
        </p>
        {event.description && (
          <p className="mt-2 line-clamp-3 text-sm text-base-content/70">
            {event.description}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-base-content/60">
          <span className="flex items-center gap-1.5">
            <Images size={16} aria-hidden />
            {event.uploads_count} uploads
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={16} aria-hidden />
            {event.guests_count} guests
          </span>
          {event.pending_uploads_count > 0 && (
            <span className="flex items-center gap-1.5 text-warning">
              <Hourglass size={16} aria-hidden />
              {event.pending_uploads_count} pending
            </span>
          )}
        </div>
        <Link
          to={`/organizer/events/${encodeURIComponent(event.public_id)}`}
          className="btn btn-primary btn-sm mt-4"
        >
          <Images size={16} aria-hidden />
          View uploads
        </Link>
      </div>
    </article>
  )
}

export default function EventsTab({
  events,
  isLoading,
  error,
  onRetry,
  token,
}: EventsTabProps) {
  const [createOpen, setCreateOpen] = useState(false)
  const queryClient = useQueryClient()

  const createMutation = useMutation({
    mutationFn: (payload: CreateEventPayload) =>
      createOrganizerEvent(token as string, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['organizer-events', token],
      })
      toast.success('Event created')
    },
  })

  const handleCreate = async (payload: CreateEventPayload) => {
    await createMutation.mutateAsync(payload)
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Events</h1>
          <p className="mt-1 text-base-content/60">
            Create events and collect photos from your guests.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} disabled={token === null}>
          <Plus size={16} aria-hidden />
          Create event
        </Button>
      </div>

      {isLoading ? (
        <div
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Loading events"
        >
          {Array.from({ length: 3 }, (_, i) => (
            <div
              key={i}
              className="skeleton aspect-[4/3] w-full rounded-3xl bg-base-200"
              aria-hidden
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6" role="alert">
          <div className="alert alert-error">
            <span>
              {rootErrorFrom(error) ??
                'Could not load your events. Please try again.'}
            </span>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        </div>
      ) : events && events.length > 0 ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.public_id} event={event} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-box border border-base-200 bg-base-100 p-10 text-center shadow-sm">
          <p className="text-base-content/60">
            You don&apos;t have any events yet. Create your first event to
            start collecting photos.
          </p>
          <Button
            className="mt-4"
            onClick={() => setCreateOpen(true)}
            disabled={token === null}
          >
            <Plus size={16} aria-hidden />
            Create event
          </Button>
        </div>
      )}

      <CreateEventModal
        open={createOpen}
        submitting={createMutation.isPending}
        onCreate={handleCreate}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  )
}
