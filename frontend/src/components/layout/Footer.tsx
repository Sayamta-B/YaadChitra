const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
]

const currentYear = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="border-t border-base-200 bg-base-100">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-10 sm:px-6 md:flex-row md:justify-between">
        <div className="text-center md:text-left">
          <p className="font-bold">YaadChitra</p>
          <p className="text-sm text-base-content/60">
            Your guests' photos, in one place.
          </p>
        </div>

        <nav aria-label="Footer" className="flex items-center gap-6">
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

        <p className="text-sm text-base-content/50">
          © {currentYear} YaadChitra
        </p>
      </div>
    </footer>
  )
}
