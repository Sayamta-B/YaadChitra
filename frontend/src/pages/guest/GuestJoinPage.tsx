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
import Button from '../../components/ui/Button'
import { parseEventJoinInput } from '../../utils/guestJoin'

/**
 * Minimal structural view of the native `BarcodeDetector` API, which is not
 * in TypeScript's DOM lib yet and is unavailable in some browsers (Firefox,
 * Safari). Callers must feature-detect via `getBarcodeDetectorCtor`.
 */
interface DetectedBarcode {
  rawValue: string
}

interface BarcodeDetectorLike {
  detect: (source: CanvasImageSource) => Promise<DetectedBarcode[]>
}

type BarcodeDetectorCtor = new (options?: {
  formats?: string[]
}) => BarcodeDetectorLike

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  const ctor = (window as unknown as { BarcodeDetector?: unknown })
    .BarcodeDetector
  return typeof ctor === 'function' ? (ctor as BarcodeDetectorCtor) : null
}

function createBarcodeDetector(): BarcodeDetectorLike | null {
  const Ctor = getBarcodeDetectorCtor()
  if (!Ctor) {
    return null
  }
  try {
    return new Ctor({ formats: ['qr_code'] })
  } catch {
    try {
      return new Ctor()
    } catch {
      return null
    }
  }
}

export default function GuestJoinPage() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const detectingRef = useRef(false)
  const navigatedRef = useRef(false)

  const [linkInput, setLinkInput] = useState('')
  const [linkError, setLinkError] = useState<string | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [decodingImage, setDecodingImage] = useState(false)
  const [detectorSupported] = useState(() => getBarcodeDetectorCtor() !== null)

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  const stopCamera = useCallback(() => {
    stopStream()
    setScanning(false)
  }, [stopStream])

  useEffect(() => stopStream, [stopStream])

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

  // Poll frames while the camera is running until a QR code is found.
  useEffect(() => {
    if (!scanning) {
      return
    }
    const detector = createBarcodeDetector()
    if (!detector) {
      return
    }
    const timer = window.setInterval(() => {
      const video = videoRef.current
      if (!video || video.readyState < 2 || detectingRef.current) {
        return
      }
      detectingRef.current = true
      detector
        .detect(video)
        .then((codes) => {
          const rawValue = codes[0]?.rawValue
          if (rawValue && !goToEvent(rawValue)) {
            setScanError(
              "That QR code isn't a YaadChitra event link. Try another one.",
            )
          }
        })
        .catch(() => {
          // A single failed frame (e.g. motion blur) shouldn't stop scanning.
        })
        .finally(() => {
          detectingRef.current = false
        })
    }, 350)
    return () => window.clearInterval(timer)
  }, [scanning, goToEvent])

  const startCamera = async () => {
    setScanError(null)
    if (!detectorSupported) {
      setScanError(
        'QR scanning is not supported in this browser. Upload a QR picture or paste the event link below.',
      )
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => undefined)
      }
      setScanning(true)
    } catch {
      stopStream()
      setScanError(
        'Could not access the camera. Allow camera permission (a secure HTTPS or localhost connection is required), or paste the event link below.',
      )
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
    if (!detectorSupported) {
      setScanError(
        'QR scanning is not supported in this browser. Paste the event link below instead.',
      )
      return
    }
    setDecodingImage(true)
    try {
      const detector = createBarcodeDetector()
      if (!detector) {
        throw new Error('BarcodeDetector unavailable')
      }
      const bitmap = await createImageBitmap(file)
      const codes = await detector.detect(bitmap)
      bitmap.close()
      const rawValue = codes[0]?.rawValue
      if (!rawValue || !goToEvent(rawValue)) {
        setScanError(
          "Couldn't find an event QR code in that picture. Try a clearer screenshot, or paste the event link below.",
        )
      }
    } catch {
      setScanError(
        "Couldn't read that picture. Try a clearer screenshot, or paste the event link below.",
      )
    } finally {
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
                {!detectorSupported && (
                  <p className="mt-3 text-left text-xs text-base-content/50">
                    Camera scanning needs a browser with QR detection (such
                    as Chrome or Edge). You can still upload a QR picture or
                    paste the link below.
                  </p>
                )}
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
