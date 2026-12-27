import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ChevronLeft, File, Play } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../context/useAuth'
import { getOrganizerEvent } from '../../api/events'
import { deleteUpload, getEventUploads, updateUploadStatus } from '../../api/uploads'
import { ApiError, resolveMediaUrl } from '../../api/client'
import Button from '../../components/ui/Button'
import EventSharePanel from '../../components/qr/EventSharePanel'
import { formatEventDate } from '../../utils/date'
import { formatFileSize } from '../../utils/format'
import { rootErrorFrom } from '../../utils/errors'
import type { Upload, UploadStatus } from '../../types/upload'
import {
  countUploadsByStatus,
  filterUploadsByStatus,
  UPLOAD_STATUS_FILTERS,
} from './mediaFilters'
import type { UploadStatusFilter } from './mediaFilters'
import UploadModerationActions, { UploadStatusBadge } from './UploadControls'
import UploadPreviewModal from './UploadPreviewModal'

const FILTER_LABELS: Record<UploadStatusFilter, string> = {
  all: 'All',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
}

interface UploadCardProps {
  upload: Upload
  busy: boolean
  onPreview: (upload: Upload) => void
  onStatusChange: (upload: Upload, status: UploadStatus) => void
  onDeleteRequest: (upload: Upload) => void
}

function UploadCard({
  upload,
  busy,
  onPreview,
  onStatusChange,
  onDeleteRequest,
}: UploadCardProps) {
  const mediaUrl = resolveMediaUrl(upload.file)

  return (
    <article className="overflow-hidden rounded-3xl bg-base-100 shadow-sm">
      <button
        type="button"
        onClick={() => onPreview(upload)}
        aria-label={`Preview ${upload.name}`}
        className="group relative block w-full focus-visible:outline-2 focus-visible:outline-primary"
      >
        {mediaUrl && upload.upload_type === 'video' ? (
          <>
            <video
              src={mediaUrl}
              preload="metadata"
              muted
              playsInline
              className="aspect-[4/3] w-full object-cover"
            />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="btn btn-circle border-0 bg-base-100/85 text-base-content shadow-sm">
                <Play size={20} aria-hidden />
              </span>
            </span>
          </>
        ) : mediaUrl ? (
          <img
            src={mediaUrl}
            alt={upload.name}
            loading="lazy"
            className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="flex aspect-[4/3] w-full items-center justify-center bg-base-200">
            <File className="size-10 text-base-content/30" aria-hidden />
          </span>
        )}
      </button>

      <div className="p-4">
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 truncate font-medium">{upload.name}</h3>
          <UploadStatusBadge status={upload.status} />
        </div>
        {upload.caption && (
          <p className="mt-1 line-clamp-2 text-sm text-base-content/70">
            {upload.caption}
          </p>
        )}
        <p className="mt-1 text-xs text-base-content/60">
          {formatEventDate(upload.created_at)} · {formatFileSize(upload.file_size)}
        </p>
        <div className="mt-3">
          <UploadModerationActions
            upload={upload}
            busy={busy}
            onStatusChange={onStatusChange}
            onDeleteRequest={onDeleteRequest}
          />
        </div>
      </div>
    </article>
  )
}

interface DeleteConfirmModalProps {
  upload: Upload | null
  pending: boolean
  onConfirm: (upload: Upload) => void
  onClose: () => void
}

function DeleteConfirmModal({
  upload,
  pending,
  onConfirm,
  onClose,
}: DeleteConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (upload && dialog && !dialog.open) {
      dialog.showModal()
    } else if (!upload && dialog?.open) {
      dialog.close()
    }
  }, [upload])

  const closeDialog = () => {
    if (!pending) {
      dialogRef.current?.close()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-label="Delete upload"
      onClose={() => {
        if (!pending) {
          onClose()
        }
      }}
      onCancel={(event) => {
        if (pending) {
          event.preventDefault()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeDialog()
        }
      }}
    >
      <div className="modal-box max-w-md">
        <h3 className="text-lg font-bold">Delete this upload?</h3>
        <p className="mt-2 text-sm text-base-content/70">
          <span className="font-medium break-all">{upload?.name}</span> will no
          longer appear in the gallery.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={closeDialog} disabled={pending}>
            Cancel
          </Button>
          <button
            type="button"
            className="btn btn-error btn-sm"
            disabled={pending || !upload}
            onClick={() => upload && onConfirm(upload)}
          >
            {pending && <span className="loading loading-spinner" aria-hidden />}
            Delete
          </button>
        </div>
      </div>
    </dialog>
  )
}

interface StatusChangeVariables {
  upload: Upload
  status: UploadStatus
}

export default function OrganizerEventPage() {
  const { publicId } = useParams<'publicId'>()
  const { getAccessToken } = useAuth()
  const token = getAccessToken()
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<UploadStatusFilter>('all')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Upload | null>(null)

  const eventQuery = useQuery({
    queryKey: ['organizer-event', token, publicId],
    queryFn: () => getOrganizerEvent(token as string, publicId as string),
    enabled: token !== null && publicId !== undefined,
  })

  const uploadsQuery = useQuery({
    queryKey: ['event-uploads', token, publicId],
    queryFn: () => getEventUploads(token as string, publicId as string),
    enabled: token !== null && publicId !== undefined,
  })

  const uploads = uploadsQuery.data ?? []
  const counts = countUploadsByStatus(uploads)
  const visibleUploads = filterUploadsByStatus(uploads, filter)
  const selectedUpload =
    uploads.find((upload) => upload.id === selectedId) ?? null
  const event = eventQuery.data

  const coverUrl = event ? resolveMediaUrl(event.cover_image) : null

  const invalidateUploadData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['event-uploads', token, publicId],
      }),
      queryClient.invalidateQueries({ queryKey: ['organizer-events', token] }),
    ])
  }

  const statusMutation = useMutation({
    mutationFn: ({ upload, status }: StatusChangeVariables) =>
      updateUploadStatus(token as string, publicId as string, upload.id, status),
    onSuccess: async (_data, variables) => {
      await invalidateUploadData()
      toast.success(
        variables.status === 'approved' ? 'Upload approved' : 'Upload rejected',
      )
    },
    onError: (error) => {
      toast.error(
        rootErrorFrom(error) ?? 'Could not update the upload. Please try again.',
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (upload: Upload) =>
      deleteUpload(token as string, publicId as string, upload.id),
    onSuccess: async (_data, variables) => {
      await invalidateUploadData()
      setDeleteTarget(null)
      setSelectedId((current) => (current === variables.id ? null : current))
      toast.success('Upload deleted')
    },
    onError: (error) => {
      toast.error(
        rootErrorFrom(error) ?? 'Could not delete the upload. Please try again.',
      )
    },
  })

  const isUploadBusy = (upload: Upload): boolean =>
    (statusMutation.isPending &&
      statusMutation.variables?.upload.id === upload.id) ||
    (deleteMutation.isPending && deleteMutation.variables?.id === upload.id)

  const handleStatusChange = (upload: Upload, status: UploadStatus) => {
    statusMutation.mutate({ upload, status })
  }

  const eventErrorMessage =
    eventQuery.error instanceof ApiError && eventQuery.error.status === 404
      ? 'This event does not exist, or it is not one of yours.'
      : (rootErrorFrom(eventQuery.error) ??
        'Could not load this event. Please try again.')

  // Used while the hero/back-button overlay can't be shown (loading/error).
  const backLink = (
    <Link
      to="/organizer?tab=events"
      className="btn btn-ghost btn-sm -ml-2 text-base-content/70"
    >
      <ArrowLeft size={16} aria-hidden />
      Back to events
    </Link>
  )

  return (
    <div className="min-h-screen bg-base-200">
      {eventQuery.isLoading ? (
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          {backLink}
          <div
            className="skeleton mt-4 h-80 w-full rounded-3xl bg-base-200"
            aria-label="Loading event"
          />
        </main>
      ) : eventQuery.error ? (
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          {backLink}
          <div className="mt-4" role="alert">
            <div className="alert alert-error">
              <span>{eventErrorMessage}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void eventQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          </div>
        </main>
      ) : event ? (
        <>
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
              to="/organizer?tab=events"
              aria-label="Back to events"
              className="btn btn-circle absolute top-4 left-4 z-10 border-0 bg-base-100/90 shadow-sm backdrop-blur hover:bg-base-100 sm:top-6 sm:left-6"
            >
              <ChevronLeft size={22} aria-hidden />
            </Link>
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

          <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
              <aside className="order-1 lg:order-2 lg:sticky lg:top-6">
                <EventSharePanel publicId={event.public_id} eventTitle={event.title} />
              </aside>

              <section className="order-2 lg:order-1" aria-label="Uploaded media">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold tracking-tight">
                    Uploaded media
                  </h2>
                  <div
                    className="flex flex-wrap gap-1"
                    role="group"
                    aria-label="Filter by status"
                  >
                    {UPLOAD_STATUS_FILTERS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setFilter(value)}
                        aria-pressed={filter === value}
                        className={[
                          'btn btn-sm',
                          filter === value ? 'btn-primary' : 'btn-outline',
                        ].join(' ')}
                      >
                        {FILTER_LABELS[value]} ({counts[value]})
                      </button>
                    ))}
                  </div>
                </div>

                {uploadsQuery.isLoading ? (
                  <div
                    className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                    aria-label="Loading uploads"
                  >
                    {Array.from({ length: 6 }, (_, i) => (
                      <div
                        key={i}
                        className="skeleton aspect-[4/5] w-full rounded-3xl bg-base-200"
                        aria-hidden
                      />
                    ))}
                  </div>
                ) : uploadsQuery.error ? (
                  <div className="mt-4" role="alert">
                    <div className="alert alert-error">
                      <span>
                        {rootErrorFrom(uploadsQuery.error) ??
                          'Could not load the uploaded media. Please try again.'}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void uploadsQuery.refetch()}
                      >
                        Retry
                      </Button>
                    </div>
                  </div>
                ) : uploads.length === 0 ? (
                  <div className="mt-4 rounded-box border border-base-200 bg-base-100 p-10 text-center shadow-sm">
                    <p className="text-base-content/60">
                      No uploads yet. Share the event link or QR code and
                      guest media will appear here.
                    </p>
                  </div>
                ) : visibleUploads.length === 0 ? (
                  <div className="mt-4 rounded-box border border-base-200 bg-base-100 p-10 text-center shadow-sm">
                    <p className="text-base-content/60">
                      No uploads are {FILTER_LABELS[filter].toLowerCase()} right
                      now.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleUploads.map((upload) => (
                      <UploadCard
                        key={upload.id}
                        upload={upload}
                        busy={isUploadBusy(upload)}
                        onPreview={(selected) => setSelectedId(selected.id)}
                        onStatusChange={handleStatusChange}
                        onDeleteRequest={setDeleteTarget}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </main>
          </>
        ) : null}

        <UploadPreviewModal
          upload={selectedUpload}
          busy={
            selectedUpload ? isUploadBusy(selectedUpload) : deleteMutation.isPending
          }
          onClose={() => setSelectedId(null)}
          onStatusChange={handleStatusChange}
          onDeleteRequest={setDeleteTarget}
        />
        <DeleteConfirmModal
          upload={deleteTarget}
          pending={deleteMutation.isPending}
          onConfirm={(upload) => deleteMutation.mutate(upload)}
          onClose={() => setDeleteTarget(null)}
        />
    </div>
  )
}
