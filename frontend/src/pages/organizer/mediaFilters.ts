import type { Upload, UploadStatus } from '../../types/upload'

export type UploadStatusFilter = 'all' | UploadStatus

/** The filter choices shown above the media grid, in display order. */
export const UPLOAD_STATUS_FILTERS: readonly UploadStatusFilter[] = [
  'all',
  'pending',
  'approved',
  'rejected',
]

export function filterUploadsByStatus(
  uploads: readonly Upload[],
  filter: UploadStatusFilter,
): Upload[] {
  if (filter === 'all') {
    return [...uploads]
  }
  return uploads.filter((upload) => upload.status === filter)
}

/** Upload counts per filter value (`all` is the total). */
export function countUploadsByStatus(
  uploads: readonly Upload[],
): Record<UploadStatusFilter, number> {
  const counts: Record<UploadStatusFilter, number> = {
    all: uploads.length,
    pending: 0,
    approved: 0,
    rejected: 0,
  }
  for (const upload of uploads) {
    counts[upload.status] += 1
  }
  return counts
}
