import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import Hero from './Hero'
import Features from './Features'
import HowItWorks from './HowItWorks'
import PublicEventsSection from './PublicEventsSection'
import Faq from './Faq'

export default function LandingPage() {
  return (
    <div id="top" className="min-h-screen bg-base-100 font-sans text-base-content">
      <Navbar />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <PublicEventsSection />
        <Faq />
      </main>
      <Footer />
    </div>
  )
}
