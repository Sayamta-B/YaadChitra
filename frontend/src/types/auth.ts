export interface RegisterPayload {
  username: string
  email: string
  password: string
  first_name: string
  last_name: string
  phone_number: string
}

export interface LoginPayload {
  username: string
  password: string
}

export interface TokenPair {
  access: string
  refresh: string
}

export interface UserProfile {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  phone_number: string | null
}
