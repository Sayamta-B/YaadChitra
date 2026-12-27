import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { X } from 'lucide-react'
import Button from '../../components/ui/Button'
import { fieldErrorsFrom, rootErrorFrom } from '../../utils/errors'
import type {
  CreateEventPayload,
  UploadPermission,
  ViewPermission,
} from '../../types/event'
import {
  initialCreateEventFormValues,
  toCreateEventPayload,
  validateCreateEventForm,
} from './createEventForm'
import type { CreateEventFormValues } from './createEventForm'

const inputClass = 'input input-bordered w-full'
const selectClass = 'select select-bordered w-full'

interface CreateEventModalProps {
  open: boolean
  submitting: boolean
  /** Creates the event; resolves on success, rejects with the API error. */
  onCreate: (payload: CreateEventPayload) => Promise<void>
  onClose: () => void
}

function FieldError({ message }: { message: string | undefined }) {
  if (!message) {
    return null
  }
  return <span className="text-xs text-error">{message}</span>
}

export default function CreateEventModal({
  open,
  submitting,
  onCreate,
  onClose,
}: CreateEventModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState<CreateEventFormValues>(
    initialCreateEventFormValues,
  )
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [rootError, setRootError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    return () => {
      if (coverPreview) {
        URL.revokeObjectURL(coverPreview)
      }
    }
  }, [coverPreview])

  const closeDialog = () => {
    if (submitting) {
      return
    }
    dialogRef.current?.close()
  }

  const resetForm = () => {
    setValues(initialCreateEventFormValues())
    setCoverPreview(null)
    setFieldErrors({})
    setRootError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleCoverChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    setValues((current) => ({ ...current, cover_image: file }))
    setCoverPreview(file ? URL.createObjectURL(file) : null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) {
      return
    }
    const clientErrors = validateCreateEventForm(values)
    setFieldErrors(clientErrors)
    setRootError(null)
    if (Object.keys(clientErrors).length > 0) {
      return
    }

    try {
      await onCreate(toCreateEventPayload(values))
      resetForm()
      onClose()
    } catch (error) {
      const serverFieldErrors = fieldErrorsFrom(error)
      setFieldErrors(serverFieldErrors)
      setRootError(
        rootErrorFrom(error) ??
          (Object.keys(serverFieldErrors).length > 0
            ? 'Please check the highlighted fields.'
            : 'Could not create the event. Please try again.'),
      )
    }
  }

  const update = <K extends keyof CreateEventFormValues>(
    key: K,
    value: CreateEventFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-label="Create event"
      onClose={() => {
        if (!submitting) {
          onClose()
        }
      }}
      onCancel={(event) => {
        if (submitting) {
          event.preventDefault()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeDialog()
        }
      }}
    >
      <div className="modal-box relative max-h-[90vh] max-w-2xl overflow-y-auto">
        <button
          type="button"
          className="btn btn-circle btn-sm absolute top-3 right-3"
          onClick={closeDialog}
          disabled={submitting}
          aria-label="Close"
        >
          <X size={16} aria-hidden />
        </button>

        <h2 className="text-xl font-bold tracking-tight">Create event</h2>
        <p className="mt-1 text-sm text-base-content/60">
          Gather photos from your guests in one place.
        </p>

        {rootError && (
          <p role="alert" className="alert alert-error mt-5 py-3 text-sm">
            {rootError}
          </p>
        )}

        <form
          className="mt-6 flex flex-col gap-4"
          onSubmit={handleSubmit}
          noValidate
        >
          <label className="flex flex-col gap-1 text-sm font-medium">
            Title
            <input
              className={inputClass}
              name="title"
              value={values.title}
              onChange={(event) => update('title', event.target.value)}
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
              onChange={(event) => update('description', event.target.value)}
              disabled={submitting}
            />
            <FieldError message={fieldErrors.description} />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium">
            Cover image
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
          </label>

          {coverPreview && (
            <img
              src={coverPreview}
              alt="Selected cover"
              className="aspect-[16/9] w-full rounded-box object-cover"
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Starts at
              <input
                className={inputClass}
                type="datetime-local"
                name="start_datetime"
                value={values.start_datetime}
                onChange={(event) =>
                  update('start_datetime', event.target.value)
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
                onChange={(event) =>
                  update('upload_expiry', event.target.value)
                }
                disabled={submitting}
              />
              <FieldError message={fieldErrors.upload_expiry} />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium">
              Who can view
              <select
                className={selectClass}
                name="view_permission"
                value={values.view_permission}
                onChange={(event) =>
                  update('view_permission', event.target.value as ViewPermission)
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
                onChange={(event) =>
                  update(
                    'upload_permission',
                    event.target.value as UploadPermission,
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
              onChange={(event) =>
                update('require_approval', event.target.checked)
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
              onClick={closeDialog}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create event
            </Button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
