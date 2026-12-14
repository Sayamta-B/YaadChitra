import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../../context/useAuth'
import Button from '../../components/ui/Button'

/**
 * Placeholder shown after login. The real organizer dashboard (event list,
 * create-event form, QR share panel) replaces this in the next step; for now
 * it proves the auth guard, session persistence, and logout work.
 */
export default function OrganizerPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    await logout()
    toast.success('Logged out')
    navigate('/', { replace: true })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 px-4 py-16">
      <div className="w-full max-w-md rounded-3xl bg-base-100 p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">Organizer</h1>
        <p className="mt-3 text-base-content/60">
          You&apos;re logged in. Your events dashboard is coming in the next
          step.
        </p>
        <div className="mt-6">
          <Button variant="outline" onClick={handleLogout} loading={loggingOut}>
            Log out
          </Button>
        </div>
      </div>
    </main>
  )
}
