import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { resolveMediaUrl } from '../../api/client'
import { formatEventDate } from '../../utils/date'
import type { PublicEvent } from '../../types/event'

interface EventHeroProps {
  event: PublicEvent
  backTo: string
  backLabel: string
  /** Optional action rendered as a floating button at the hero's top-right. */
  topRightAction?: ReactNode
}

/**
 * Full-width event banner: cover image (or warm gradient) with the date,
 * title, and description overlaid, plus a floating circular back button.
 */
export default function EventHero({
  event,
  backTo,
  backLabel,
  topRightAction,
}: EventHeroProps) {
  const coverUrl = resolveMediaUrl(event.cover_image)

  return (
    <section className="relative">
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={event.title}
          className="h-[52vh] max-h-[520px] min-h-[340px] w-full object-cover"
        />
      ) : (
        <div className="h-[52vh] max-h-[520px] min-h-[340px] w-full bg-gradient-to-br from-amber-200 via-rose-200 to-orange-100" />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
        aria-hidden
      />
      <Link
        to={backTo}
        aria-label={backLabel}
        className="btn btn-circle absolute top-4 left-4 z-10 border-0 bg-base-100/90 shadow-sm backdrop-blur hover:bg-base-100 sm:top-6 sm:left-6"
      >
        <ChevronLeft size={22} aria-hidden />
      </Link>
      {topRightAction && (
        <div className="absolute top-4 right-4 z-10 sm:top-6 sm:right-6">
          {topRightAction}
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
          <p className="text-sm font-medium text-white/80">
            {formatEventDate(event.start_datetime)}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-balance text-white sm:text-5xl">
            {event.title}
          </h1>
          {event.description && (
            <p className="mt-3 line-clamp-3 max-w-3xl whitespace-pre-line text-white/85">
              {event.description}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
