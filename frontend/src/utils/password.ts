export interface PasswordPairErrors {
  password?: string
  confirm?: string
}

/**
 * Client-only password/confirmation validation for the register form.
 * Length is reported first (under Password); a mismatch is reported under
 * Confirm. The confirmation value is never sent to the backend.
 */
export function validatePasswordPair(
  password: string,
  confirmPassword: string,
): PasswordPairErrors {
  if (password.length < 8) {
    return { password: 'Password must be at least 8 characters.' }
  }
  if (password !== confirmPassword) {
    return { confirm: 'Passwords do not match.' }
  }
  return {}
}
