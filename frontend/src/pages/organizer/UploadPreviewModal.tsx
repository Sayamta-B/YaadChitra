import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { resolveMediaUrl } from '../../api/client'
import { formatEventDate } from '../../utils/date'
import { formatFileSize } from '../../utils/format'
import type { Upload, UploadStatus } from '../../types/upload'
import UploadModerationActions, { UploadStatusBadge } from './UploadControls'

interface UploadPreviewModalProps {
  upload: Upload | null
  /** True while a moderation mutation for this upload is in flight. */
  busy?: boolean
  onClose: () => void
  /**
   * Moderation callbacks. When both are omitted the preview is read-only
   * (guest gallery); when both are set, approve/reject/delete actions show.
   */
  onStatusChange?: (upload: Upload, status: UploadStatus) => void
  onDeleteRequest?: (upload: Upload) => void
}

/** Full-size preview of one upload, with moderation actions when provided. */
export default function UploadPreviewModal({
  upload,
  busy = false,
  onClose,
  onStatusChange,
  onDeleteRequest,
}: UploadPreviewModalProps) {
  const showModerationActions =
    onStatusChange !== undefined && onDeleteRequest !== undefined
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
    if (!busy) {
      dialogRef.current?.close()
    }
  }

  const mediaUrl = upload ? resolveMediaUrl(upload.file) : null

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-label={upload ? `Preview of ${upload.name}` : 'Upload preview'}
      onClose={onClose}
      onCancel={(event) => {
        if (busy) {
          event.preventDefault()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeDialog()
        }
      }}
    >
      <div className="modal-box relative max-w-4xl overflow-hidden p-0">
        <button
          type="button"
          className="btn btn-circle btn-sm absolute top-3 right-3 z-10 bg-base-100/90 shadow-sm"
          onClick={closeDialog}
          disabled={busy}
          aria-label="Close"
        >
          <X size={16} aria-hidden />
        </button>

        {upload && mediaUrl && (
          <>
            {upload.upload_type === 'video' ? (
              <video
                src={mediaUrl}
                controls
                preload="auto"
                className="max-h-[70vh] w-full bg-black object-contain"
              />
            ) : (
              <img
                src={mediaUrl}
                alt={upload.name}
                className="max-h-[70vh] w-full bg-base-200 object-contain"
              />
            )}

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 flex-1 truncate font-semibold">
                  {upload.name}
                </h3>
                <UploadStatusBadge status={upload.status} />
              </div>

              {upload.caption && (
                <p className="mt-2 whitespace-pre-line text-base-content/70">
                  {upload.caption}
                </p>
              )}

              <p className="mt-2 text-sm text-base-content/60">
                Uploaded {formatEventDate(upload.created_at)} ·{' '}
                {formatFileSize(upload.file_size)}
              </p>

              {showModerationActions && (
                <div className="mt-4">
                  <UploadModerationActions
                    upload={upload}
                    busy={busy}
                    onStatusChange={onStatusChange}
                    onDeleteRequest={onDeleteRequest}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
