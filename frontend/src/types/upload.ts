export type UploadStatus = 'pending' | 'approved' | 'rejected'

export type UploadType = 'image' | 'video' | 'other'

/** Shape returned by the uploads API (`UploadSerializer`). */
export interface Upload {
  id: number
  name: string
  /** Media path relative to the API origin (see `resolveMediaUrl`). */
  file: string
  caption: string
  upload_type: UploadType
  file_size: number
  status: UploadStatus
  is_deleted: boolean
  created_at: string
}
