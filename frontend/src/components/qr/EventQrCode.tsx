import type { Ref } from 'react'
import { QRCodeSVG } from 'qrcode.react'

interface EventQrCodeProps {
  /** Full URL (or any text) to encode in the QR code. */
  value: string
  /** Rendered size in pixels. The underlying SVG scales cleanly. */
  size?: number
  /** Accessible name announced for the QR image. */
  title?: string
  /** Receives the rendered SVG element, e.g. to export it as a PNG. */
  ref?: Ref<SVGSVGElement>
}

export default function EventQrCode({
  value,
  size = 256,
  title,
  ref,
}: EventQrCodeProps) {
  return (
    <QRCodeSVG
      ref={ref}
      value={value}
      size={size}
      // M tolerates ~15% damage — a good balance of scan reliability on
      // print and code density for a URL of this length.
      level="M"
      // Quiet-zone margin that scanners need around the code.
      includeMargin
      bgColor="#ffffff"
      fgColor="#000000"
      role="img"
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
    </QRCodeSVG>
  )
}
