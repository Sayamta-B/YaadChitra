const steps = [
  {
    title: 'Create your event',
    description:
      'Add a title and date, and choose who can view and upload.',
  },
  {
    title: 'Share the link',
    description: 'Send one link to your guests — no chasing people for photos.',
  },
  {
    title: 'Approve & enjoy',
    description:
      'Review uploads if approval is on, then relive the day in one gallery.',
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          How it works
        </h2>

        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="card bg-base-100 shadow-sm">
              <div className="card-body">
                <span className="text-3xl font-bold text-primary">
                  {index + 1}
                </span>
                <h3 className="card-title text-base">{step.title}</h3>
                <p className="text-sm text-base-content/70">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
