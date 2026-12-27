import { Camera, Heart, Image as ImageIcon, Images } from 'lucide-react'
import { useNavigate } from 'react-router'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/useAuth'

const photoPlaceholders = [
  {
    Icon: Camera,
    className:
      'bg-gradient-to-br from-amber-200 via-rose-200 to-orange-100',
  },
  {
    Icon: Heart,
    className:
      'bg-gradient-to-br from-rose-200 via-orange-100 to-amber-200',
  },
  {
    Icon: Images,
    className:
      'bg-gradient-to-br from-orange-100 via-amber-200 to-rose-200',
  },
  {
    Icon: ImageIcon,
    className:
      'bg-gradient-to-br from-amber-100 via-rose-100 to-orange-200',
  },
]

export default function Hero() {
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
    <section className="overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Your guests' photos, in one place
          </h1>
          <p className="mt-5 max-w-xl text-lg text-base-content/70">
            Create an event, share one link, and let guests upload their
            photos and videos. You approve what goes public — every memory,
            kept in one beautiful gallery.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={handleCreateEvent}>
              Create your event
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/join')}
            >
              Join as guest
            </Button>
          </div>
        </div>

        <div
          aria-hidden
          className="grid grid-cols-2 gap-3 [&>*:nth-child(odd)]:rotate-2 [&>*:nth-child(even)]:-rotate-2"
        >
          {photoPlaceholders.map(({ Icon, className }, index) => (
            <div
              key={index}
              className={`flex aspect-[4/3] items-center justify-center rounded-3xl shadow-sm ${className}`}
            >
              <Icon className="size-10 text-base-content/30" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
