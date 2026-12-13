const faqs = [
  {
    question: "Who can see my event's photos?",
    answer:
      'You choose: make the event public for anyone, or link-only so only people with the link can view it.',
  },
  {
    question: 'Can I approve photos before they appear?',
    answer:
      'Yes. Approval is optional per event — turn it on and you review every upload before it goes public.',
  },
  {
    question: 'What can guests upload?',
    answer:
      'JPG, PNG, or WebP images up to 10 MB, and MP4, MOV, or WebM videos up to 100 MB.',
  },
  {
    question: 'Can I close uploads after the event?',
    answer:
      'Yes, events can have an upload expiry date, so guests upload within the window you set.',
  },
]

export default function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 bg-base-200/50">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          Frequently asked questions
        </h2>

        <div className="mt-10 flex flex-col gap-3">
          {faqs.map((faq, index) => (
            <div
              key={faq.question}
              className="collapse collapse-plus border border-base-300 bg-base-100"
            >
              <input
                type="radio"
                name="faq-accordion"
                defaultChecked={index === 0}
                aria-label={faq.question}
              />
              <div className="collapse-title font-medium">{faq.question}</div>
              <div className="collapse-content">
                <p className="text-base-content/70">{faq.answer}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
