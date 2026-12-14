import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../../context/useAuth'
import { fieldErrorsFrom, rootErrorFrom } from '../../utils/errors'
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [rootError, setRootError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (name: keyof RegisterPayload, value: string) => {
    setValues((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFieldErrors({})
    setRootError(null)
    setSubmitting(true)
    try {
      await registerAndLogin(values)
      toast.success('Account created — welcome to YaadChitra')
      navigate('/organizer', { replace: true })
    } catch (error) {
      const errors = fieldErrorsFrom(error)
      setFieldErrors(errors)
      // Registration succeeded but auto-login failed: send them to login
      // rather than showing a misleading form error. Registration field
      // errors (e.g. duplicate username) arrive with a 400 and fields set.
      if (!rootErrorFrom(error) && Object.keys(errors).length === 0) {
        toast.error('Account created — please log in')
        navigate('/login', { replace: true })
        return
      }
      setRootError(rootErrorFrom(error) ?? 'Could not create your account.')
    } finally {
      setSubmitting(false)
    }
  }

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
          {fields.map((field) => (
            <label key={field.name} className="flex flex-col gap-1 text-sm font-medium">
              {field.label}
              <input
                className={inputClass}
                type={field.type ?? 'text'}
                name={field.name}
                autoComplete={field.autoComplete}
                minLength={field.minLength}
                value={values[field.name]}
                onChange={(event) => handleChange(field.name, event.target.value)}
                required
              />
              {fieldErrors[field.name] && (
                <span className="text-xs text-error">{fieldErrors[field.name]}</span>
              )}
            </label>
          ))}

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
