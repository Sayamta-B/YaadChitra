import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Images } from 'lucide-react'
import { getPublicEvents } from '../../api/events'
import { resolveMediaUrl } from '../../api/client'
import { formatEventDate } from '../../utils/date'
import type { PublicEvent } from '../../types/event'
import PublicEventDetailModal from './PublicEventDetailModal'

const MAX_EVENTS_SHOWN = 6

function EventCard({
  event,
  onSelect,
}: {
  event: PublicEvent
  onSelect: (publicId: string) => void
}) {
  const coverUrl = resolveMediaUrl(event.cover_image)

  return (
    <button
      type="button"
      onClick={() => onSelect(event.public_id)}
      className="group w-full overflow-hidden rounded-3xl bg-base-100 text-left shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={event.title}
          className="aspect-[16/9] w-full object-cover transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-amber-200 via-rose-200 to-orange-100">
          <Images className="size-10 text-base-content/30" />
        </div>
      )}

      <div className="p-5">
        <h3 className="font-semibold">{event.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-base-content/60">
          <CalendarDays className="size-4" aria-hidden />
          {formatEventDate(event.start_datetime)}
        </p>
        {event.description && (
          <p className="mt-2 line-clamp-3 text-sm text-base-content/70">
            {event.description}
          </p>
        )}
      </div>
    </button>
  )
}

export default function PublicEventsSection() {
  const [selectedPublicId, setSelectedPublicId] = useState<string | null>(null)

  const { data: events, isPending, isError } = useQuery({
    queryKey: ['public-events'],
    queryFn: getPublicEvents,
  })

  if (isPending) {
    return (
      <section id="public-events" className="scroll-mt-20" aria-busy="true">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <h2 className="text-center text-3xl font-bold tracking-tight">
            Public events
          </h2>
          <div className="mt-10 flex justify-center">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        </div>
        <PublicEventDetailModal
          publicId={selectedPublicId}
          onClose={() => setSelectedPublicId(null)}
        />
      </section>
    )
  }

  if (isError) {
    return (
      <section id="public-events" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 lg:py-24">
          <h2 className="text-3xl font-bold tracking-tight">Public events</h2>
          <p className="mt-4 text-base-content/60">
            Couldn&apos;t load public events. Please try again later.
          </p>
        </div>
        <PublicEventDetailModal
          publicId={selectedPublicId}
          onClose={() => setSelectedPublicId(null)}
        />
      </section>
    )
  }

  if (!events || events.length === 0) {
    return (
      <PublicEventDetailModal
        publicId={selectedPublicId}
        onClose={() => setSelectedPublicId(null)}
      />
    )
  }

  return (
    <section id="public-events" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          Public events
        </h2>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.slice(0, MAX_EVENTS_SHOWN).map((event) => (
            <EventCard
              key={event.public_id}
              event={event}
              onSelect={setSelectedPublicId}
            />
          ))}
        </div>
      </div>

      <PublicEventDetailModal
        publicId={selectedPublicId}
        onClose={() => setSelectedPublicId(null)}
      />
    </section>
  )
}
