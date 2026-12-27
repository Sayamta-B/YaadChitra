import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { updateOrganizerEvent } from '../../api/events'
import { resolveMediaUrl } from '../../api/client'
import Button from '../../components/ui/Button'
import { fieldErrorsFrom, rootErrorFrom } from '../../utils/errors'
import type {
  OrganizerEvent,
  UploadPermission,
  ViewPermission,
} from '../../types/event'
import {
  eventToFormValues,
  toCreateEventPayload,
  validateCreateEventForm,
} from './createEventForm'
import type { CreateEventFormValues } from './createEventForm'

const inputClass = 'input input-bordered w-full'
const selectClass = 'select select-bordered w-full'

interface EventSettingsFormProps {
  event: OrganizerEvent
  token: string | null
  /** Called after a successful save (e.g. to close a hosting modal). */
  onSaved?: () => void
  /** Notified whenever the save mutation starts/stops (e.g. to block closing). */
  onSubmittingChange?: (submitting: boolean) => void
}

function FieldError({ message }: { message: string | undefined }) {
  if (!message) {
    return null
  }
  return <span className="text-xs text-error">{message}</span>
}

/**
 * Edit form for an existing event's details. The parent keys this by
 * `event.updated_at`, so a successful save (which bumps `updated_at`)
 * remounts the form with the server's values.
 */
export default function EventSettingsForm({
  event,
  token,
  onSaved,
  onSubmittingChange,
}: EventSettingsFormProps) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState<CreateEventFormValues>(() =>
    eventToFormValues(event),
  )
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [rootError, setRootError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (coverPreview) {
        URL.revokeObjectURL(coverPreview)
      }
    }
  }, [coverPreview])

  const updateMutation = useMutation({
    mutationFn: (payload: ReturnType<typeof toCreateEventPayload>) =>
      updateOrganizerEvent(token as string, event.public_id, payload),
    onSuccess: async () => {
      setFieldErrors({})
      setRootError(null)
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['organizer-event', token, event.public_id],
        }),
        queryClient.invalidateQueries({ queryKey: ['organizer-events', token] }),
      ])
      toast.success('Event updated')
      onSaved?.()
    },
    onError: (error) => {
      const serverFieldErrors = fieldErrorsFrom(error)
      setFieldErrors(serverFieldErrors)
      setRootError(
        rootErrorFrom(error) ??
          (Object.keys(serverFieldErrors).length > 0
            ? 'Please check the highlighted fields.'
            : 'Could not update the event. Please try again.'),
      )
    },
  })

  const submitting = updateMutation.isPending

  useEffect(() => {
    onSubmittingChange?.(submitting)
  }, [submitting, onSubmittingChange])

  const update = <K extends keyof CreateEventFormValues>(
    key: K,
    value: CreateEventFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const handleCoverChange = (changeEvent: ChangeEvent<HTMLInputElement>) => {
    const file = changeEvent.target.files?.[0] ?? null
    update('cover_image', file)
    setCoverPreview(file ? URL.createObjectURL(file) : null)
  }

  const clearSelectedCover = () => {
    update('cover_image', null)
    setCoverPreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleReset = () => {
    setValues(eventToFormValues(event))
    setCoverPreview(null)
    setFieldErrors({})
    setRootError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault()
    if (submitting) {
      return
    }
    const clientErrors = validateCreateEventForm(values)
    setFieldErrors(clientErrors)
    setRootError(null)
    if (Object.keys(clientErrors).length > 0) {
      return
    }
    updateMutation.mutate(toCreateEventPayload(values))
  }

  const existingCoverUrl = resolveMediaUrl(event.cover_image)

  return (
    <form
      className="mt-6 flex flex-col gap-4"
      onSubmit={handleSubmit}
      noValidate
    >
      {rootError && (
        <p role="alert" className="alert alert-error py-3 text-sm">
          {rootError}
        </p>
      )}

      <label className="flex flex-col gap-1 text-sm font-medium">
        Title
        <input
          className={inputClass}
          name="title"
          value={values.title}
          onChange={(changeEvent) => update('title', changeEvent.target.value)}
          disabled={submitting}
          required
        />
        <FieldError message={fieldErrors.title} />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Description
        <textarea
          className="textarea textarea-bordered w-full"
          name="description"
          rows={3}
          value={values.description}
          onChange={(changeEvent) =>
            update('description', changeEvent.target.value)
          }
          disabled={submitting}
        />
        <FieldError message={fieldErrors.description} />
      </label>

      <div className="flex flex-col gap-1 text-sm font-medium">
        Cover image
        {values.cover_image && coverPreview ? (
          <>
            <img
              src={coverPreview}
              alt="New cover preview"
              className="h-40 w-full rounded-box object-cover"
            />
            <button
              type="button"
              className="btn btn-ghost btn-xs self-start text-error"
              onClick={clearSelectedCover}
              disabled={submitting}
            >
              <X size={14} aria-hidden />
              Remove new cover
            </button>
          </>
        ) : existingCoverUrl ? (
          <>
            <img
              src={existingCoverUrl}
              alt="Current cover"
              className="h-40 w-full rounded-box object-cover"
            />
            <span className="text-xs font-normal text-base-content/50">
              Current cover — upload a new image to replace it.
            </span>
          </>
        ) : null}
        <input
          ref={fileInputRef}
          className="file-input file-input-bordered w-full"
          type="file"
          name="cover_image"
          accept="image/*"
          onChange={handleCoverChange}
          disabled={submitting}
        />
        <FieldError message={fieldErrors.cover_image} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Starts at
          <input
            className={inputClass}
            type="datetime-local"
            name="start_datetime"
            value={values.start_datetime}
            onChange={(changeEvent) =>
              update('start_datetime', changeEvent.target.value)
            }
            disabled={submitting}
            required
          />
          <FieldError message={fieldErrors.start_datetime} />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Uploads until (optional)
          <input
            className={inputClass}
            type="datetime-local"
            name="upload_expiry"
            value={values.upload_expiry}
            onChange={(changeEvent) =>
              update('upload_expiry', changeEvent.target.value)
            }
            disabled={submitting}
          />
          <span className="text-xs font-normal text-base-content/50">
            Leave empty for no deadline.
          </span>
          <FieldError message={fieldErrors.upload_expiry} />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Who can view
          <select
            className={selectClass}
            name="view_permission"
            value={values.view_permission}
            onChange={(changeEvent) =>
              update('view_permission', changeEvent.target.value as ViewPermission)
            }
            disabled={submitting}
          >
            <option value="link">Anyone with the link</option>
            <option value="public">Anyone (public event)</option>
          </select>
          <FieldError message={fieldErrors.view_permission} />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Who can upload
          <select
            className={selectClass}
            name="upload_permission"
            value={values.upload_permission}
            onChange={(changeEvent) =>
              update(
                'upload_permission',
                changeEvent.target.value as UploadPermission,
              )
            }
            disabled={submitting}
          >
            <option value="disabled">Uploads are closed</option>
            <option value="link">Anyone with the link</option>
            <option value="public">Anyone</option>
          </select>
          <FieldError message={fieldErrors.upload_permission} />
        </label>
      </div>

      <label className="flex items-center gap-3 text-sm font-medium">
        <input
          className="toggle toggle-primary"
          type="checkbox"
          name="require_approval"
          checked={values.require_approval}
          onChange={(changeEvent) =>
            update('require_approval', changeEvent.target.checked)
          }
          disabled={submitting}
        />
        Require approval for uploaded photos
        <FieldError message={fieldErrors.require_approval} />
      </label>

      <div className="mt-2 flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={handleReset}
          disabled={submitting}
        >
          Discard changes
        </Button>
        <Button type="submit" loading={submitting}>
          Save changes
        </Button>
      </div>
    </form>
  )
}
