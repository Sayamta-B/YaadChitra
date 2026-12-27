import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { X } from 'lucide-react'
import { getPublicEvent } from '../../api/events'
import { resolveMediaUrl } from '../../api/client'
import { formatEventDate } from '../../utils/date'
import EventSharePanel from '../../components/qr/EventSharePanel'
import type { PublicEvent } from '../../types/event'

interface PublicEventDetailModalProps {
  publicId: string | null
  onClose: () => void
}

function permissionLabel(event: PublicEvent): { label: string; value: string }[] {
  const view =
    event.view_permission === 'public'
      ? 'Anyone (public event)'
      : 'Anyone with the link'

  const upload =
    event.upload_permission === 'disabled'
      ? 'Uploads are closed'
      : event.upload_permission === 'public'
        ? 'Anyone can upload'
        : 'Anyone with the link can upload'

  const rows = [
    { label: 'Who can view', value: view },
    { label: 'Who can upload', value: upload },
    {
      label: 'Photo approval',
      value: event.require_approval ? 'Required by the organiser' : 'Not required',
    },
  ]

  if (event.upload_expiry) {
    rows.push({
      label: 'Uploads until',
      value: formatEventDate(event.upload_expiry),
    })
  }

  return rows
}

export default function PublicEventDetailModal({
  publicId,
  onClose,
}: PublicEventDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const { data: event, isPending, isError } = useQuery({
    queryKey: ['public-event', publicId],
    queryFn: () => getPublicEvent(publicId as string),
    enabled: publicId !== null,
  })

  useEffect(() => {
    const dialog = dialogRef.current
    if (publicId !== null && dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [publicId])

  const closeDialog = () => {
    dialogRef.current?.close()
  }

  const coverUrl = event ? resolveMediaUrl(event.cover_image) : null

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-label={event ? event.title : 'Event details'}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeDialog()
        }
      }}
    >
      <div className="modal-box relative max-w-2xl overflow-hidden p-0">
        <button
          type="button"
          className="btn btn-circle btn-sm absolute top-3 right-3 z-10 bg-base-100/90 shadow-sm"
          onClick={closeDialog}
          aria-label="Close"
        >
          <X className="size-4" />
        </button>

        <div className="max-h-[calc(100dvh-2.5rem)] overflow-y-auto overscroll-contain">
        {publicId !== null && isPending && (
          <div className="flex items-center justify-center px-6 py-24">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        )}

        {publicId !== null && isError && (
          <div className="px-6 py-24 text-center">
            <p className="font-medium">Couldn't load this event.</p>
            <p className="mt-1 text-sm text-base-content/60">
              Please close this and try again later.
            </p>
          </div>
        )}

        {event && (
          <>
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={event.title}
                className="aspect-[16/7] w-full object-cover"
              />
            ) : (
              <div className="aspect-[16/7] w-full bg-gradient-to-br from-amber-200 via-rose-200 to-orange-100" />
            )}

            <div className="px-6 py-6 sm:px-8">
              <p className="text-sm font-medium text-primary">
                {formatEventDate(event.start_datetime)}
              </p>

              <h3 className="mt-1 text-2xl font-bold tracking-tight">
                {event.title}
              </h3>

              {event.description && (
                <p className="mt-3 whitespace-pre-line text-base-content/70">
                  {event.description}
                </p>
              )}

              <div className="mt-6">
                <Link
                  to={`/e/${encodeURIComponent(event.public_id)}`}
                  className="btn btn-primary"
                >
                  Join event
                </Link>
              </div>

              <div className="mt-6">
                <EventSharePanel
                  variant="compact"
                  publicId={event.public_id}
                  eventTitle={event.title}
                />
              </div>

              <dl className="mt-6 divide-y divide-base-200 border-y border-base-200">
                {permissionLabel(event).map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <dt className="text-base-content/60">{row.label}</dt>
                    <dd className="font-medium">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </>
        )}
        </div>
      </div>
    </dialog>
  )
}
