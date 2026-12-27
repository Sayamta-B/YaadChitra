import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { OrganizerEvent } from '../../types/event'
import EventSettingsForm from './EventSettingsForm'

interface EventSettingsModalProps {
  event: OrganizerEvent
  token: string | null
  open: boolean
  onClose: () => void
}

/**
 * Modal hosting the event settings form. Closes automatically after a
 * successful save; closing is blocked while the save is in flight.
 */
export default function EventSettingsModal({
  event,
  token,
  open,
  onClose,
}: EventSettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [submitting, setSubmitting] = useState(false)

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

  const closeDialog = () => {
    if (!submitting) {
      dialogRef.current?.close()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-label="Event settings"
      onClose={() => {
        if (!submitting) {
          onClose()
        }
      }}
      onCancel={(cancelEvent) => {
        if (submitting) {
          cancelEvent.preventDefault()
        }
      }}
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget) {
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

        <h2 className="text-xl font-bold tracking-tight">Event settings</h2>
        <p className="mt-1 text-sm text-base-content/60">
          Update the details guests see. Changes apply as soon as you save.
        </p>

        <EventSettingsForm
          key={event.updated_at}
          event={event}
          token={token}
          onSaved={onClose}
          onSubmittingChange={setSubmitting}
        />
      </div>
    </dialog>
  )
}
