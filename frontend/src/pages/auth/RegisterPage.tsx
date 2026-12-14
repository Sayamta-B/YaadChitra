import { Fragment, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../../context/useAuth'
import { classifyAuthError } from '../../utils/errors'
import { validatePasswordPair } from '../../utils/password'
import Button from '../../components/ui/Button'
import type { RegisterPayload } from '../../types/auth'

const inputClass = 'input input-bordered w-full'

interface FieldConfig {
  name: keyof RegisterPayload
  label: string
  type?: string
  autoComplete?: string
  minLength?: number
}

// Every field here is required by the backend RegisterSerializer.
const fields: FieldConfig[] = [
  { name: 'username', label: 'Username', autoComplete: 'username' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    minLength: 8,
  },
  { name: 'first_name', label: 'First name', autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', autoComplete: 'family-name' },
  { name: 'phone_number', label: 'Phone number', type: 'tel', autoComplete: 'tel' },
]

const initialValues: RegisterPayload = {
  username: '',
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  phone_number: '',
}

export default function RegisterPage() {
  const { registerAndLogin } = useAuth()
  const navigate = useNavigate()

  const [values, setValues] = useState<RegisterPayload>(initialValues)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [rootError, setRootError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // Synchronous re-entrancy guard: `submitting` state alone cannot stop a
  // second submit fired before React re-renders (e.g. Enter key).
  const inFlightRef = useRef(false)

  const handleChange = (name: keyof RegisterPayload, value: string) => {
    setValues((current) => ({ ...current, [name]: value }))
    if (name === 'password') {
      setPasswordError(null)
    }
    if (fieldErrors[name]) {
      setFieldErrors((current) => ({ ...current, [name]: '' }))
    }
  }

  const handleConfirmChange = (value: string) => {
    setConfirmPassword(value)
    setConfirmError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (inFlightRef.current) {
      return
    }

    const emptyFields = fields.filter(
      (field) => !values[field.name].trim()
    )

    if (emptyFields.length > 0) {
      setFieldErrors(
        Object.fromEntries(
          emptyFields.map((field) => [
            field.name,
            `${field.label} is required.`,
          ])
        )
      )
      return
    }

    // Client-only checks first; confirmPassword is never sent to the API.
    const pairErrors = validatePasswordPair(values.password, confirmPassword)
    setPasswordError(pairErrors.password ?? null)
    setConfirmError(pairErrors.confirm ?? null)
    if (pairErrors.password || pairErrors.confirm) {
      return
    }

    setFieldErrors({})
    setRootError(null)
    inFlightRef.current = true
    setSubmitting(true)
    try {
      const result = await registerAndLogin(values)
      if (result.outcome === 'authenticated') {
        toast.success('Account created — welcome to YaadChitra')
        navigate('/organizer', { replace: true })
      } else {
        // Registration succeeded; only the automatic login failed. There
        // is no session yet, so the user must log in explicitly.
        toast.error('Account created — please log in')
        navigate('/login', {
          replace: true,
          state: { username: values.username },
        })
      }
    } catch (error) {
      // Registration itself failed (validation incl. duplicates, network,
      // server, or an unexpected response). Stay on the page and show
      // what actually happened — never infer success from empty errors.
      const classified = classifyAuthError(error)
      setFieldErrors(classified.fields)
      setRootError(
        classified.kind === 'validation'
          ? (classified.message ?? 'Please check the highlighted fields.')
          : (classified.message ?? 'Could not create your account.'),
      )
    } finally {
      inFlightRef.current = false
      setSubmitting(false)
    }
  }

  const confirmField = (
    <label className="flex flex-col gap-1 text-sm font-medium">
      Confirm password
      <input
        id="register-confirm-password"
        className={inputClass}
        type="password"
        name="confirmPassword"
        autoComplete="new-password"
        minLength={8}
        value={confirmPassword}
        onChange={(event) => handleConfirmChange(event.target.value)}
        aria-invalid={confirmError !== null || undefined}
        aria-describedby={confirmError ? 'register-confirm-error' : undefined}
        disabled={submitting}
        required
      />
      {confirmError && (
        <span id="register-confirm-error" role="alert" className="text-xs text-error">
          {confirmError}
        </span>
      )}
    </label>
  )

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 px-4 py-16">
      <div className="w-full max-w-md rounded-3xl bg-base-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">Create account</h1>
        <p className="mt-2 text-sm text-base-content/60">
          Register as an organizer to create events and share them with your
          guests.
        </p>

        {rootError && (
          <p role="alert" className="alert alert-error mt-5 py-3 text-sm">
            {rootError}
          </p>
        )}

        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          {fields.map((field) => {
            const clientError =
              field.name === 'password' ? passwordError : null
            const serverError = fieldErrors[field.name]
            const errorText = clientError ?? (serverError || null)
            return (
              <Fragment key={field.name}>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  {field.label}
                  <input
                    id={`register-${field.name}`}
                    className={inputClass}
                    type={field.type ?? 'text'}
                    name={field.name}
                    autoComplete={field.autoComplete}
                    minLength={field.minLength}
                    value={values[field.name]}
                    onChange={(event) =>
                      handleChange(field.name, event.target.value)
                    }
                    aria-invalid={errorText !== null || undefined}
                    aria-describedby={
                      errorText ? `register-${field.name}-error` : undefined
                    }
                    disabled={submitting}
                    required
                  />
                  {errorText && (
                    <span
                      id={`register-${field.name}-error`}
                      role="alert"
                      className="text-xs text-error"
                    >
                      {errorText}
                    </span>
                  )}
                </label>
                {field.name === 'password' && confirmField}
              </Fragment>
            )
          })}

          <Button type="submit" loading={submitting} className="mt-2 w-full">
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-base-content/60">
          Already have an account?{' '}
          <Link to="/login" className="link-primary font-medium">
            Log in
          </Link>
        </p>
      </div>
    </main>
  )
}
