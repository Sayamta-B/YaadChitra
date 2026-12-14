export type ViewPermission = 'public' | 'link'

export type UploadPermission = 'disabled' | 'public' | 'link'

export interface PublicEvent {
  id: number
  public_id: string
  title: string
  description: string
  cover_image: string | null
  start_datetime: string
  upload_expiry: string | null
  view_permission: ViewPermission
  upload_permission: UploadPermission
  require_approval: boolean
  created_at: string
  updated_at: string
}
