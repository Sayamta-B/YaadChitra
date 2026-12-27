import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowLeft,
  Camera,
  Link2,
  QrCode,
  Square,
  Upload,
} from 'lucide-react'
import type { IScannerControls } from '@zxing/browser'
import Button from '../../components/ui/Button'
import { parseEventJoinInput } from '../../utils/guestJoin'

/**
 * QR decoding uses ZXing (`@zxing/browser`, loaded lazily on demand) rather
 * than the native `BarcodeDetector` API, whose availability and QR-format
 * support vary by browser/OS build. Camera access itself still requires a
 * secure context (HTTPS or localhost) in every browser.
 */
function cameraErrorMessage(error: unknown): string {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    return 'Camera access needs a secure connection (HTTPS or localhost). Open this page over HTTPS, or paste the event link below.'
  }
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') {
      return 'Camera permission was denied. Allow camera access in your browser settings, or paste the event link below.'
    }
    if (
      error.name === 'NotFoundError' ||
      error.name === 'OverconstrainedError'
    ) {
      return 'No camera was found on this device. You can upload a QR picture or paste the event link below.'
    }
  }
  return 'Could not access the camera. You can upload a QR picture or paste the event link below.'
}

export default function GuestJoinPage() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const navigatedRef = useRef(false)
  const scanSessionRef = useRef(0)
  const lastInvalidCodeRef = useRef<string | null>(null)

  const [linkInput, setLinkInput] = useState('')
  const [linkError, setLinkError] = useState<string | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [decodingImage, setDecodingImage] = useState(false)

  const stopCamera = useCallback(() => {
    scanSessionRef.current += 1
    controlsRef.current?.stop()
    controlsRef.current = null
    setScanning(false)
  }, [])

  useEffect(() => {
    return () => {
      controlsRef.current?.stop()
      controlsRef.current = null
    }
  }, [])

  const goToEvent = useCallback(
    (rawValue: string): boolean => {
      const publicId = parseEventJoinInput(rawValue)
      if (!publicId || navigatedRef.current) {
        return false
      }
      navigatedRef.current = true
      stopCamera()
      navigate(`/e/${publicId}`)
      return true
    },
    [navigate, stopCamera],
  )

  const startCamera = async () => {
    setScanError(null)
    lastInvalidCodeRef.current = null
    const video = videoRef.current
    if (!video) {
      return
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setScanError(cameraErrorMessage(null))
      return
    }

    const session = ++scanSessionRef.current
    setScanning(true)
    // Let the video element become visible before ZXing attaches the stream.
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve())
    })

    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser')
      const reader = new BrowserQRCodeReader()
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: 'environment' }, audio: false },
        video,
        (result) => {
          if (!result) {
            return
          }
          const rawValue = result.getText()
          if (
            !goToEvent(rawValue) &&
            lastInvalidCodeRef.current !== rawValue
          ) {
            lastInvalidCodeRef.current = rawValue
            setScanError(
              "That QR code isn't a YaadChitra event link. Try another one.",
            )
          }
        },
      )
      // The user may have stopped the camera while ZXing was starting up.
      if (scanSessionRef.current !== session) {
        controls.stop()
        return
      }
      controlsRef.current = controls
    } catch (error) {
      if (scanSessionRef.current !== session) {
        return
      }
      controlsRef.current?.stop()
      controlsRef.current = null
      setScanning(false)
      setScanError(cameraErrorMessage(error))
    }
  }

  const handleQrImageChange = async (
    changeEvent: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = changeEvent.target.files?.[0]
    changeEvent.target.value = ''
    if (!file) {
      return
    }
    setScanError(null)
    setDecodingImage(true)
    const objectUrl = URL.createObjectURL(file)
    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser')
      const reader = new BrowserQRCodeReader()
      const result = await reader.decodeFromImageUrl(objectUrl)
      if (!goToEvent(result.getText())) {
        setScanError(
          "Couldn't find an event QR code in that picture. Try a clearer screenshot, or paste the event link below.",
        )
      }
    } catch {
      setScanError(
        "Couldn't find an event QR code in that picture. Try a clearer screenshot, or paste the event link below.",
      )
    } finally {
      URL.revokeObjectURL(objectUrl)
      setDecodingImage(false)
    }
  }

  const handleLinkSubmit = (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault()
    if (goToEvent(linkInput)) {
      return
    }
    setLinkError(
      "That doesn't look like an event link. Paste the full link you were sent, or the event ID.",
    )
  }

  return (
    <div className="min-h-screen bg-base-200">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Link
          to="/"
          className="btn btn-ghost btn-sm -ml-2 text-base-content/70"
        >
          <ArrowLeft size={16} aria-hidden />
          Back to home
        </Link>

        <div className="mx-auto mt-6 w-full max-w-xl">
          <section className="rounded-3xl bg-base-100 p-6 text-center shadow-sm sm:p-10">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <QrCode size={28} aria-hidden />
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight">
              Join an event
            </h1>
            <p className="mt-2 text-base-content/60">
              Scan the QR code at the venue, upload a picture of it, or paste
              the event link you were sent.
            </p>

            {scanError && (
              <p
                role="alert"
                className="alert alert-error mt-6 py-3 text-left text-sm"
              >
                {scanError}
              </p>
            )}

            {/* Always mounted (hidden while idle) so the stream can attach
                before scanning starts. */}
            <video
              ref={videoRef}
              playsInline
              muted
              className={
                scanning
                  ? 'mt-4 aspect-[4/3] w-full rounded-box bg-black object-cover'
                  : 'hidden'
              }
            />
            {scanning ? (
              <>
                <p className="mt-3 text-center text-sm text-base-content/60">
                  Point your camera at the event&apos;s QR code…
                </p>
                <div className="mt-4 flex justify-center">
                  <Button variant="outline" onClick={stopCamera}>
                    <Square size={16} aria-hidden />
                    Stop camera
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Button
                  className="mt-6 w-full"
                  onClick={() => void startCamera()}
                  disabled={decodingImage}
                >
                  <Camera size={16} aria-hidden />
                  Scan with camera
                </Button>
              </>
            )}
            <div className="divider my-6">or</div>

            <div className="text-left">
              <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                <Upload size={16} aria-hidden />
                Upload a QR picture
              </h2>
              <p className="mt-1 text-sm text-base-content/60">
                Already have a screenshot or photo of the QR code? Upload it
                here.
              </p>
              <label className="mt-3 flex flex-col gap-1 text-sm font-medium">
                QR picture
                <input
                  className="file-input file-input-bordered w-full"
                  type="file"
                  name="qr_image"
                  accept="image/*"
                  onChange={(changeEvent) =>
                    void handleQrImageChange(changeEvent)
                  }
                  disabled={decodingImage || scanning}
                />
              </label>
              {decodingImage && (
                <p className="mt-3 flex items-center gap-2 text-sm text-base-content/60">
                  <span className="loading loading-spinner loading-xs" aria-hidden />
                  Reading QR code…
                </p>
              )}
            </div>

            <div className="divider my-6">or</div>

            <div className="text-left">
              <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                <Link2 size={16} aria-hidden />
                Paste the event link
              </h2>
              <form
                className="mt-3"
                onSubmit={handleLinkSubmit}
                noValidate
              >
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Event link or ID
                  <span className="flex flex-col gap-2 sm:flex-row">
                    <input
                      className="input input-bordered w-full"
                      name="event_link"
                      inputMode="url"
                      placeholder="https://…/e/… or the event ID"
                      value={linkInput}
                      onChange={(changeEvent) => {
                        setLinkInput(changeEvent.target.value)
                        setLinkError(null)
                      }}
                    />
                    <Button type="submit" className="shrink-0">
                      Join event
                    </Button>
                  </span>
                  {linkError && (
                    <span className="text-xs text-error">{linkError}</span>
                  )}
                </label>
              </form>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
