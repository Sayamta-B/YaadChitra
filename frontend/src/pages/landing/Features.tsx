import { BadgeCheck, Images, Link2, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface Feature {
  Icon: LucideIcon
  title: string
  description: string
}

const features: Feature[] = [
  {
    Icon: Link2,
    title: 'One link for everyone',
    description:
      'Share a single link and guests can upload straight from their phones.',
  },
  {
    Icon: ShieldCheck,
    title: "You're in control",
    description:
      'Make the event public, or keep it link-only for invited guests.',
  },
  {
    Icon: BadgeCheck,
    title: "Approve before it's public",
    description:
      'Optionally review every photo before it appears in the gallery.',
  },
  {
    Icon: Images,
    title: 'Photos and videos',
    description: 'Images up to 10 MB and videos up to 100 MB.',
  },
]

export default function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-base-200/50">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          Everything your event photos need
        </h2>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ Icon, title, description }) => (
            <div key={title} className="card bg-base-100 shadow-sm">
              <div className="card-body">
                <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <h3 className="card-title text-base">{title}</h3>
                <p className="text-sm text-base-content/70">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
