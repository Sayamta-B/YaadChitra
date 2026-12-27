import { Check, Trash2, X } from 'lucide-react'
import Button from '../../components/ui/Button'
import type { Upload, UploadStatus } from '../../types/upload'

const STATUS_BADGES: Record<UploadStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'badge-warning' },
  approved: { label: 'Approved', className: 'badge-success' },
  rejected: { label: 'Rejected', className: 'badge-error' },
}

export function UploadStatusBadge({ status }: { status: UploadStatus }) {
  const badge = STATUS_BADGES[status]
  return <span className={`badge badge-sm ${badge.className}`}>{badge.label}</span>
}

interface UploadModerationActionsProps {
  upload: Upload
  /** True while a status/delete mutation for this upload is in flight. */
  busy: boolean
  onStatusChange: (upload: Upload, status: UploadStatus) => void
  onDeleteRequest: (upload: Upload) => void
}

/**
 * Approve/reject/delete controls for one upload. Which status buttons show
 * depends on the current status (pending gets both; an approved upload can
 * still be rejected and vice versa).
 */
export default function UploadModerationActions({
  upload,
  busy,
  onStatusChange,
  onDeleteRequest,
}: UploadModerationActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {upload.status !== 'approved' && (
        <Button
          size="sm"
          loading={busy}
          disabled={busy}
          onClick={() => onStatusChange(upload, 'approved')}
        >
          <Check size={14} aria-hidden />
          Approve
        </Button>
      )}
      {upload.status !== 'rejected' && (
        <Button
          variant="outline"
          size="sm"
          loading={busy}
          disabled={busy}
          onClick={() => onStatusChange(upload, 'rejected')}
        >
          <X size={14} aria-hidden />
          Reject
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="text-error"
        disabled={busy}
        onClick={() => onDeleteRequest(upload)}
        aria-label={`Delete ${upload.name}`}
      >
        <Trash2 size={16} aria-hidden />
        Delete
      </Button>
    </div>
  )
}
