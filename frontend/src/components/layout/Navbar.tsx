import { useNavigate } from 'react-router'
import Button from '../ui/Button'
import { useAuth } from '../../context/useAuth'

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
]

export default function Navbar() {
  const { isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()

  const handleCreateEvent = () => {
    if (isAuthenticated || isLoading) {
      // Let ProtectedRoute decide/redirect if the session turns out stale.
      navigate('/organizer')
    } else {
      navigate('/login', { state: { from: '/organizer' } })
    }
  }
  return (
    <header className="sticky top-0 z-50 border-b border-base-200 bg-base-100/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#top" className="text-lg font-bold tracking-tight">
          YaadChitra
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-base-content/70 transition-colors hover:text-base-content"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <Button size="sm" onClick={handleCreateEvent}>
          Create your event
        </Button>
      </div>
    </header>
  )
}
