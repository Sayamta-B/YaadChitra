import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import {
  ArrowLeft,
  Check,
  File,
  Hourglass,
  LogOut,
  Pencil,
  Play,
  Upload as UploadIcon,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { getPublicEvent, registerGuest } from '../../api/events'
import {
  createGuestUpload,
  getGuestGallery,
  getMyGuestUploads,
  updateGuestUploadCaption,
} from '../../api/uploads'
import { ApiError, resolveMediaUrl } from '../../api/client'
import Button from '../../components/ui/Button'
import EventHero from '../../components/events/EventHero'
import UploadPreviewModal from '../organizer/UploadPreviewModal'
import { UploadStatusBadge } from '../organizer/UploadControls'
import { formatEventDate } from '../../utils/date'
import { formatFileSize } from '../../utils/format'
import { fieldErrorsFrom, rootErrorFrom } from '../../utils/errors'
import {
  clearGuestSession,
  loadGuestSession,
  saveGuestSession,
} from '../../utils/guestSession'
import type { GuestSession } from '../../types/guest'
import type { Upload } from '../../types/upload'

const inputClass = 'input input-bordered w-full'
const ACCEPTED_FILE_ACCEPT = '.jpg,.jpeg,.png,.webp,.mp4,.mov,.webm'
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.webm']
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_VIDEO_BYTES = 100 * 1024 * 1024

function fileExtension(file: File): string {
  const dotIndex = file.name.lastIndexOf('.')
  return dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : ''
}

/** Client-side mirror of the backend's upload limits; first problem wins. */
function validateSelectedFiles(files: readonly File[]): string | null {
  for (const file of files) {
    const extension = fileExtension(file)
    if (IMAGE_EXTENSIONS.includes(extension)) {
      if (file.size > MAX_IMAGE_BYTES) {
        return `"${file.name}" is larger than the 10 MB limit for images.`
      }
    } else if (VIDEO_EXTENSIONS.includes(extension)) {
      if (file.size > MAX_VIDEO_BYTES) {
        return `"${file.name}" is larger than the 100 MB limit for videos.`
      }
    } else {
      return `"${file.name}" isn't supported. Use JPG, PNG, WEBP, MP4, MOV, or WEBM.`
    }
  }
  return null
}

function FieldError({ message }: { message: string | undefined }) {
  if (!message) {
    return null
  }
  return <span className="text-xs text-error">{message}</span>
}

function FileThumb({ file }: { file: File }) {
  const url = useMemo(
    () =>
      IMAGE_EXTENSIONS.includes(fileExtension(file))
        ? URL.createObjectURL(file)
        : null,
    [file],
  )

  useEffect(() => {
    return () => {
      if (url) {
        URL.revokeObjectURL(url)
      }
    }
  }, [url])

  return url ? (
    <img
      src={url}
      alt=""
      className="size-12 shrink-0 rounded-box object-cover"
    />
  ) : (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-box bg-base-100">
      {VIDEO_EXTENSIONS.includes(fileExtension(file)) ? (
        <Play size={18} aria-hidden />
      ) : (
        <File size={18} aria-hidden />
      )}
    </span>
  )
}

interface GalleryCardProps {
  upload: Upload
  onPreview: (upload: Upload) => void
}

function GalleryCard({ upload, onPreview }: GalleryCardProps) {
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
        <h3 className="truncate font-medium">{upload.name}</h3>
        {upload.caption && (
          <p className="mt-1 line-clamp-2 text-sm text-base-content/70">
            {upload.caption}
          </p>
        )}
        <p className="mt-1 text-xs text-base-content/60">
          {formatEventDate(upload.created_at)} · {formatFileSize(upload.file_size)}
        </p>
      </div>
    </article>
  )
}

interface MyUploadCardProps {
  upload: Upload
  editing: boolean
  draft: string
  busy: boolean
  onPreview: (upload: Upload) => void
  onEditStart: (upload: Upload) => void
  onDraftChange: (value: string) => void
  onSave: (upload: Upload) => void
  onCancelEdit: () => void
}

function MyUploadCard({
  upload,
  editing,
  draft,
  busy,
  onPreview,
  onEditStart,
  onDraftChange,
  onSave,
  onCancelEdit,
}: MyUploadCardProps) {
  const mediaUrl = resolveMediaUrl(upload.file)

  return (
    <article className="flex gap-3 rounded-3xl bg-base-100 p-3 shadow-sm">
      <button
        type="button"
        onClick={() => onPreview(upload)}
        aria-label={`Preview ${upload.name}`}
        className="relative shrink-0 self-start overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-primary"
      >
        {mediaUrl && upload.upload_type === 'video' ? (
          <>
            <video
              src={mediaUrl}
              preload="metadata"
              muted
              playsInline
              className="size-20 object-cover"
            />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-white">
              <Play size={18} aria-hidden />
            </span>
          </>
        ) : mediaUrl ? (
          <img
            src={mediaUrl}
            alt={upload.name}
            loading="lazy"
            className="size-20 object-cover"
          />
        ) : (
          <span className="flex size-20 items-center justify-center bg-base-200">
            <File className="size-6 text-base-content/30" aria-hidden />
          </span>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 truncate font-medium">{upload.name}</h3>
          <UploadStatusBadge status={upload.status} />
        </div>
        <p className="mt-0.5 text-xs text-base-content/60">
          {formatEventDate(upload.created_at)} · {formatFileSize(upload.file_size)}
        </p>

        {editing ? (
          <div className="mt-2">
            <textarea
              className="textarea textarea-bordered w-full"
              rows={2}
              value={draft}
              onChange={(event) => onDraftChange(event.target.value)}
              disabled={busy}
              aria-label="Caption"
            />
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                loading={busy}
                disabled={busy}
                onClick={() => onSave(upload)}
              >
                <Check size={14} aria-hidden />
                Save caption
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onCancelEdit}
                disabled={busy}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-1">
            {upload.caption ? (
              <p className="line-clamp-2 text-sm whitespace-pre-line text-base-content/70">
                {upload.caption}
              </p>
            ) : (
              <p className="text-sm text-base-content/40 italic">No caption</p>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 -ml-2 text-base-content/70"
              onClick={() => onEditStart(upload)}
            >
              <Pencil size={14} aria-hidden />
              Edit caption
            </Button>
          </div>
        )}
      </div>
    </article>
  )
}

interface UploadPayload {
  files: File[]
  caption: string
}

interface CaptionPayload {
  upload: Upload
  caption: string
}

export default function GuestEventPage() {
  const { publicId } = useParams<'publicId'>()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [session, setSession] = useState<GuestSession | null>(() =>
    publicId ? loadGuestSession(publicId) : null,
  )
  const [name, setName] = useState('')
  const [joinFieldErrors, setJoinFieldErrors] = useState<Record<string, string>>({})
  const [joinRootError, setJoinRootError] = useState<string | null>(null)

  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploadCaption, setUploadCaption] = useState('')
  const [uploadFieldErrors, setUploadFieldErrors] = useState<Record<string, string>>(
    {},
  )
  const [selectedUploadId, setSelectedUploadId] = useState<number | null>(null)

  const [editingCaptionId, setEditingCaptionId] = useState<number | null>(null)
  const [captionDraft, setCaptionDraft] = useState('')
  // Captured once on mount for the upload-expiry check (the backend still
  // enforces the deadline on submit; a refresh re-evaluates it).
  const [pageLoadedAtMs] = useState(() => Date.now())
  const sessionExpiryNotifiedRef = useRef(false)

  const eventQuery = useQuery({
    queryKey: ['public-event-guest', publicId],
    queryFn: () => getPublicEvent(publicId as string),
    enabled: publicId !== undefined,
  })
  const event = eventQuery.data

  const myUploadsQuery = useQuery({
    queryKey: ['guest-my-uploads', publicId, session?.access_token],
    queryFn: () =>
      getMyGuestUploads(session?.access_token as string, publicId as string),
    enabled: publicId !== undefined && session !== null,
  })

  // A rejected guest token (e.g. guest record removed) ends the session:
  // derive the effective session during render so the UI falls back to the
  // join card, and only clear storage / notify once in the effect below.
  const guestSessionExpired =
    myUploadsQuery.error instanceof ApiError &&
    myUploadsQuery.error.status === 401
  const effectiveSession = guestSessionExpired ? null : session

  useEffect(() => {
    if (
      guestSessionExpired &&
      publicId &&
      !sessionExpiryNotifiedRef.current
    ) {
      sessionExpiryNotifiedRef.current = true
      clearGuestSession(publicId)
      toast.error('Your guest session is no longer valid. Please join again.')
    }
  }, [guestSessionExpired, publicId])

  const galleryQuery = useQuery({
    queryKey: ['guest-gallery', publicId],
    queryFn: () => getGuestGallery(publicId as string),
    enabled: publicId !== undefined && effectiveSession !== null,
  })

  const joinMutation = useMutation({
    mutationFn: (guestName: string) =>
      registerGuest(publicId as string, guestName),
    onSuccess: (data) => {
      saveGuestSession(publicId as string, data)
      sessionExpiryNotifiedRef.current = false
      setSession(data)
      setName('')
      setJoinFieldErrors({})
      setJoinRootError(null)
      toast.success(`Welcome, ${data.name}`)
    },
    onError: (error) => {
      const fields = fieldErrorsFrom(error)
      setJoinFieldErrors(fields)
      setJoinRootError(
        rootErrorFrom(error) ??
          (Object.keys(fields).length > 0
            ? 'Please check the highlighted fields.'
            : 'Could not join this event. Please try again.'),
      )
    },
  })

  const invalidateGuestMedia = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['guest-gallery', publicId] }),
      queryClient.invalidateQueries({
        queryKey: ['guest-my-uploads', publicId, session?.access_token],
      }),
    ])
  }

  const uploadMutation = useMutation({
    mutationFn: async ({ files, caption }: UploadPayload) => {
      for (const file of files) {
        await createGuestUpload(
          session?.access_token as string,
          publicId as string,
          file,
          caption,
        )
      }
      return files.length
    },
    onSuccess: async (count) => {
      await invalidateGuestMedia()
      setSelectedFiles([])
      setUploadCaption('')
      setUploadFieldErrors({})
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      toast.success(
        count === 1 ? 'Upload added' : `${count} uploads added`,
      )
    },
    onError: (error) => {
      const fields = fieldErrorsFrom(error)
      setUploadFieldErrors(fields)
      toast.error(
        rootErrorFrom(error) ??
          (Object.keys(fields).length > 0
            ? 'Please check the highlighted fields.'
            : 'Could not upload. Please try again.'),
      )
    },
  })

  const captionMutation = useMutation({
    mutationFn: ({ upload, caption }: CaptionPayload) =>
      updateGuestUploadCaption(
        session?.access_token as string,
        publicId as string,
        upload.id,
        caption,
      ),
    onSuccess: async () => {
      await invalidateGuestMedia()
      setEditingCaptionId(null)
      toast.success('Caption updated')
    },
    onError: (error) => {
      toast.error(
        rootErrorFrom(error) ?? 'Could not update the caption. Please try again.',
      )
    },
  })

  const handleJoinSubmit = (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault()
    if (joinMutation.isPending) {
      return
    }
    setJoinRootError(null)
    if (!name.trim()) {
      setJoinFieldErrors({ name: 'Tell the organizer your name.' })
      return
    }
    setJoinFieldErrors({})
    joinMutation.mutate(name.trim())
  }

  const handleLeave = () => {
    if (publicId) {
      clearGuestSession(publicId)
    }
    setSession(null)
    setSelectedFiles([])
    setUploadCaption('')
    setUploadFieldErrors({})
    setSelectedUploadId(null)
    setEditingCaptionId(null)
    toast.success('You left this event')
  }

  const handleFilesChange = (changeEvent: ChangeEvent<HTMLInputElement>) => {
    setSelectedFiles(Array.from(changeEvent.target.files ?? []))
    setUploadFieldErrors({})
  }

  const handleUploadSubmit = (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault()
    if (uploadMutation.isPending || selectedFiles.length === 0) {
      return
    }
    const validationError = validateSelectedFiles(selectedFiles)
    if (validationError) {
      setUploadFieldErrors({ file: validationError })
      return
    }
    setUploadFieldErrors({})
    uploadMutation.mutate({
      files: selectedFiles,
      caption: uploadCaption.trim(),
    })
  }

  const galleryUploads = galleryQuery.data ?? []
  const myUploads = myUploadsQuery.data ?? []
  const selectedGalleryUpload =
    galleryUploads.find((upload) => upload.id === selectedUploadId) ?? null
  const selectedMyUpload =
    myUploads.find((upload) => upload.id === selectedUploadId) ?? null
  const selectedUpload = selectedGalleryUpload ?? selectedMyUpload

  const uploadsClosed = event?.upload_permission === 'disabled'
  const uploadsExpired = event?.upload_expiry
    ? new Date(event.upload_expiry).getTime() <= pageLoadedAtMs
    : false

  const eventErrorMessage =
    eventQuery.error instanceof ApiError && eventQuery.error.status === 404
      ? 'This event does not exist, or it is no longer available.'
      : (rootErrorFrom(eventQuery.error) ??
        'Could not load this event. Please try again.')

  const backLink = (
    <Link
      to="/"
      className="btn btn-ghost btn-sm -ml-2 text-base-content/70"
    >
      <ArrowLeft size={16} aria-hidden />
      Back to home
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
          <EventHero event={event} backTo="/" backLabel="Back to home" />

          <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            {!effectiveSession ? (
              <section className="mx-auto max-w-md rounded-3xl bg-base-100 p-6 shadow-sm sm:p-8">
                <h2 className="text-xl font-bold tracking-tight">
                  Join this event
                </h2>
                <p className="mt-1 text-sm text-base-content/60">
                  Add your name to upload photos and videos to the gallery.
                </p>

                {joinRootError && (
                  <p
                    role="alert"
                    className="alert alert-error mt-5 py-3 text-sm"
                  >
                    {joinRootError}
                  </p>
                )}

                <form
                  className="mt-6 flex flex-col gap-4"
                  onSubmit={handleJoinSubmit}
                  noValidate
                >
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Your name
                    <input
                      className={inputClass}
                      name="name"
                      autoComplete="name"
                      value={name}
                      onChange={(changeEvent) =>
                        setName(changeEvent.target.value)
                      }
                      disabled={joinMutation.isPending}
                      required
                    />
                    <FieldError message={joinFieldErrors.name} />
                  </label>
                  <Button
                    type="submit"
                    loading={joinMutation.isPending}
                    className="w-full"
                  >
                    Join event
                  </Button>
                </form>
              </section>
            ) : (
              <>
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-box bg-base-100 p-4 shadow-sm">
                  <p className="text-sm text-base-content/70">
                    Joining as{' '}
                    <span className="font-semibold text-base-content">
                      {effectiveSession.name}
                    </span>
                  </p>
                  <Button variant="ghost" size="sm" onClick={handleLeave}>
                    <LogOut size={16} aria-hidden />
                    Leave event
                  </Button>
                </section>

                <section className="mt-6 rounded-3xl bg-base-100 p-6 shadow-sm sm:p-8">
                  <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
                    <UploadIcon size={20} aria-hidden />
                    Share your photos &amp; videos
                  </h2>

                  {uploadsClosed ? (
                    <p className="alert mt-4 py-3 text-sm">
                      Uploads are closed for this event.
                    </p>
                  ) : uploadsExpired ? (
                    <p className="alert mt-4 py-3 text-sm">
                      Uploads ended on{' '}
                      {event.upload_expiry
                        ? formatEventDate(event.upload_expiry)
                        : ''}{' '}
                      for this event.
                    </p>
                  ) : (
                    <form
                      className="mt-5 flex flex-col gap-4"
                      onSubmit={handleUploadSubmit}
                      noValidate
                    >
                      <label className="flex flex-col gap-1 text-sm font-medium">
                        Files
                        <input
                          ref={fileInputRef}
                          className="file-input file-input-bordered w-full"
                          type="file"
                          name="file"
                          accept={ACCEPTED_FILE_ACCEPT}
                          multiple
                          onChange={handleFilesChange}
                          disabled={uploadMutation.isPending}
                        />
                        <span className="text-xs font-normal text-base-content/50">
                          JPG, PNG, or WEBP up to 10 MB · MP4, MOV, or WEBM up
                          to 100 MB
                        </span>
                        <FieldError message={uploadFieldErrors.file} />
                      </label>

                      {selectedFiles.length > 0 && (
                        <ul className="flex flex-col gap-2">
                          {selectedFiles.map((file, index) => (
                            <li
                              key={`${file.name}-${index}`}
                              className="flex items-center gap-3 rounded-box bg-base-200/60 p-2"
                            >
                              <FileThumb file={file} />
                              <span className="min-w-0 flex-1 truncate text-sm">
                                {file.name}
                              </span>
                              <span className="text-xs text-base-content/60">
                                {formatFileSize(file.size)}
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm btn-circle"
                                disabled={uploadMutation.isPending}
                                onClick={() =>
                                  setSelectedFiles((current) =>
                                    current.filter((_, i) => i !== index),
                                  )
                                }
                                aria-label={`Remove ${file.name}`}
                              >
                                <X size={16} aria-hidden />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      <label className="flex flex-col gap-1 text-sm font-medium">
                        Caption (optional)
                        <textarea
                          className="textarea textarea-bordered w-full"
                          name="caption"
                          rows={2}
                          value={uploadCaption}
                          onChange={(changeEvent) =>
                            setUploadCaption(changeEvent.target.value)
                          }
                          disabled={uploadMutation.isPending}
                        />
                        <FieldError message={uploadFieldErrors.caption} />
                      </label>

                      {event.require_approval && (
                        <p className="alert alert-info py-3 text-sm">
                          <Hourglass size={16} aria-hidden />
                          The organizer reviews uploads before they appear in
                          the gallery. Yours will show under &ldquo;My
                          uploads&rdquo; below straight away.
                        </p>
                      )}

                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          loading={uploadMutation.isPending}
                          disabled={selectedFiles.length === 0}
                        >
                          <UploadIcon size={16} aria-hidden />
                          {uploadMutation.isPending
                            ? 'Uploading…'
                            : selectedFiles.length > 1
                              ? `Upload ${selectedFiles.length} files`
                              : 'Upload'}
                        </Button>
                      </div>
                    </form>
                  )}
                </section>

                <section className="mt-10" aria-label="My uploads">
                  <h2 className="text-xl font-bold tracking-tight">
                    My uploads ({myUploads.length})
                  </h2>

                  {myUploadsQuery.isLoading ? (
                    <div className="mt-4 flex flex-col gap-3">
                      {Array.from({ length: 2 }, (_, i) => (
                        <div
                          key={i}
                          className="skeleton h-28 w-full rounded-3xl bg-base-200"
                          aria-hidden
                        />
                      ))}
                    </div>
                  ) : myUploadsQuery.error ? (
                    <div className="mt-4" role="alert">
                      <div className="alert alert-error">
                        <span>
                          {rootErrorFrom(myUploadsQuery.error) ??
                            'Could not load your uploads. Please try again.'}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void myUploadsQuery.refetch()}
                        >
                          Retry
                        </Button>
                      </div>
                    </div>
                  ) : myUploads.length === 0 ? (
                    <div className="mt-4 rounded-box border border-base-200 bg-base-100 p-8 text-center shadow-sm">
                      <p className="text-base-content/60">
                        You haven&apos;t uploaded anything yet.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-col gap-3">
                      {myUploads.map((upload) => (
                        <MyUploadCard
                          key={upload.id}
                          upload={upload}
                          editing={editingCaptionId === upload.id}
                          draft={captionDraft}
                          busy={
                            captionMutation.isPending &&
                            captionMutation.variables?.upload.id === upload.id
                          }
                          onPreview={(selected) =>
                            setSelectedUploadId(selected.id)
                          }
                          onEditStart={(selected) => {
                            setEditingCaptionId(selected.id)
                            setCaptionDraft(selected.caption)
                          }}
                          onDraftChange={setCaptionDraft}
                          onSave={(selected) =>
                            captionMutation.mutate({
                              upload: selected,
                              caption: captionDraft.trim(),
                            })
                          }
                          onCancelEdit={() => setEditingCaptionId(null)}
                        />
                      ))}
                    </div>
                  )}
                </section>

                <section className="mt-10" aria-label="Gallery">
                  <h2 className="text-xl font-bold tracking-tight">
                    Gallery ({galleryUploads.length})
                  </h2>

                  {galleryQuery.isLoading ? (
                    <div
                      className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                      aria-label="Loading gallery"
                    >
                      {Array.from({ length: 6 }, (_, i) => (
                        <div
                          key={i}
                          className="skeleton aspect-[4/3] w-full rounded-3xl bg-base-200"
                          aria-hidden
                        />
                      ))}
                    </div>
                  ) : galleryQuery.error ? (
                    <div className="mt-4" role="alert">
                      <div className="alert alert-error">
                        <span>
                          {rootErrorFrom(galleryQuery.error) ??
                            'Could not load the gallery. Please try again.'}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void galleryQuery.refetch()}
                        >
                          Retry
                        </Button>
                      </div>
                    </div>
                  ) : galleryUploads.length === 0 ? (
                    <div className="mt-4 rounded-box border border-base-200 bg-base-100 p-10 text-center shadow-sm">
                      <p className="text-base-content/60">
                        Nothing here yet — be the first to add a photo or
                        video.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {galleryUploads.map((upload) => (
                        <GalleryCard
                          key={upload.id}
                          upload={upload}
                          onPreview={(selected) =>
                            setSelectedUploadId(selected.id)
                          }
                        />
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </main>
        </>
      ) : null}

      <UploadPreviewModal
        upload={selectedUpload}
        onClose={() => setSelectedUploadId(null)}
      />
    </div>
  )
}
