import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import EventQrCode from './EventQrCode'
import Button from '../ui/Button'
import { downloadSvgAsPng, qrFilenameForTitle } from '../../utils/qr'

interface EventSharePanelProps {
  publicId: string
  eventTitle: string
  /**
   * `default` is a standalone share card; `compact` is a smaller horizontal
   * strip for embedding inside other surfaces (e.g. the event detail modal).
   */
  variant?: 'default' | 'compact'
}

export default function EventSharePanel({
  publicId,
  eventTitle,
  variant = 'default',
}: EventSharePanelProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [copied, setCopied] = useState(false)
  const [downloading, setDownloading] = useState(false)

  // Built from the current origin so the QR is correct wherever the app is
  // served from (LAN dev address, preview, or production domain).
  const joinUrl = `${window.location.origin}/e/${encodeURIComponent(publicId)}`

  useEffect(() => {
    if (!copied) {
      return
    }
    const timeout = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timeout)
  }, [copied])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopied(true)
      toast.success('Event link copied')
    } catch {
      toast.error('Could not copy the link — copy it manually below')
    }
  }

  const handleDownload = async () => {
    const svg = svgRef.current
    if (!svg) {
      toast.error('QR code is not ready yet')
      return
    }
    try {
      setDownloading(true)
      await downloadSvgAsPng(svg, qrFilenameForTitle(eventTitle))
      toast.success('QR code downloaded')
    } catch {
      toast.error('Could not download the QR code')
    } finally {
      setDownloading(false)
    }
  }

  const copyButton = (
    <Button variant="outline" size={variant === 'compact' ? 'sm' : 'md'} onClick={handleCopy}>
      {copied ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
      {copied ? 'Copied' : 'Copy link'}
    </Button>
  )

  const downloadButton = (
    <Button
      size={variant === 'compact' ? 'sm' : 'md'}
      onClick={handleDownload}
      loading={downloading}
    >
      <Download className="size-4" aria-hidden />
      Download QR
    </Button>
  )

  if (variant === 'compact') {
    return (
      <section
        className="rounded-2xl bg-base-200/60 p-4"
        aria-labelledby="share-event-heading-compact"
      >
        <h3 id="share-event-heading-compact" className="text-base font-semibold">
          Share this event
        </h3>
        <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="shrink-0 rounded-xl border border-base-300 bg-white p-3">
            <EventQrCode
              ref={svgRef}
              value={joinUrl}
              size={160}
              title={`QR code for ${eventTitle}`}
            />
          </div>
          <div className="min-w-0 text-center sm:text-left">
            <p className="text-sm text-base-content/60">
              Guests scan this code to open the event and upload their photos.
            </p>
            <p className="mt-3 break-all rounded-lg bg-base-100/70 px-3 py-2 font-mono text-[11px] text-base-content/80">
              {joinUrl}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {copyButton}
              {downloadButton}
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="rounded-3xl bg-base-100 p-6 shadow-sm sm:p-8" aria-labelledby="share-event-heading">
      <h3 id="share-event-heading" className="text-center text-xl font-semibold">
        Share this event
      </h3>
      <p className="mt-2 text-center text-sm text-base-content/60">
        Guests scan this code to open the event and upload their photos.
      </p>

      <div className="mt-6 flex justify-center">
        <div className="rounded-2xl border border-base-300 bg-white p-4">
          <EventQrCode
            ref={svgRef}
            value={joinUrl}
            size={224}
            title={`QR code for ${eventTitle}`}
          />
        </div>
      </div>

      <p className="mt-6 break-all rounded-xl bg-base-200 px-4 py-3 text-center font-mono text-xs text-base-content/80">
        {joinUrl}
      </p>

      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {copyButton}
        {downloadButton}
      </div>
    </section>
  )
}
