/**
 * A registered event guest (`GuestRegistrationSerializer`). The
 * `access_token` is the guest's credential: sent as
 * `Authorization: Guest <access_token>` on upload endpoints.
 */
export interface GuestSession {
  id: number
  name: string
  access_token: string
  created_at: string
}
