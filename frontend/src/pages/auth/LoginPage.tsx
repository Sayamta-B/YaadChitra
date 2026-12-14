import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../../context/useAuth'
import { classifyAuthError } from '../../utils/errors'
import Button from '../../components/ui/Button'

const inputClass = 'input input-bordered w-full'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Prefilled when arriving here after registration-auto-login failed.
  const stateUsername = (location.state as { username?: unknown } | null)
    ?.username
  const [username, setUsername] = useState(
    typeof stateUsername === 'string' ? stateUsername : '',
  )
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [rootError, setRootError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inFlightRef = useRef(false)

  const fromState = (location.state as { from?: unknown } | null)?.from
  const from =
    typeof fromState === 'string' && fromState.startsWith('/')
      ? fromState
      : '/organizer'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (inFlightRef.current) {
      return
    }
    setFieldErrors({})
    setRootError(null)
    inFlightRef.current = true
    setSubmitting(true)
    try {
      await login({ username, password })
      toast.success('Welcome back')
      navigate(from, { replace: true })
    } catch (error) {
      const classified = classifyAuthError(error)
      setFieldErrors(classified.fields)
      setRootError(
        classified.kind === 'validation'
          ? (classified.message ?? 'Please check the highlighted fields.')
          : (classified.message ?? 'Could not log in. Please try again.'),
      )
    } finally {
      inFlightRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 px-4 py-16">
      <div className="w-full max-w-md rounded-3xl bg-base-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">Log in</h1>
        <p className="mt-2 text-sm text-base-content/60">
          Log in to create and manage your events.
        </p>

        {rootError && (
          <p role="alert" className="alert alert-error mt-5 py-3 text-sm">
            {rootError}
          </p>
        )}

        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Username
            <input
              className={inputClass}
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={submitting}
              required
            />
            {fieldErrors.username && (
              <span className="text-xs text-error">{fieldErrors.username}</span>
            )}
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium">
            Password
            <input
              className={inputClass}
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              required
            />
            {fieldErrors.password && (
              <span className="text-xs text-error">{fieldErrors.password}</span>
            )}
          </label>

          <Button type="submit" loading={submitting} className="mt-2 w-full">
            Log in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-base-content/60">
          No account yet?{' '}
          <Link to="/register" className="link-primary font-medium">
            Register
          </Link>
        </p>
      </div>
    </main>
  )
}
