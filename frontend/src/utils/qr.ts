/**
 * Export a rendered QR SVG element as a high-resolution PNG: serialize it,
 * rasterize at `pixelSize` on a white canvas, then download the blob.
 * Generating directly from the SVG (rather than capturing the on-screen
 * render) keeps the exported code crisp at print size.
 */
export function downloadSvgAsPng(
  svg: SVGSVGElement,
  filename: string,
  pixelSize = 1024,
): Promise<void> {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(pixelSize))
  clone.setAttribute('height', String(pixelSize))

  const svgBlob = new Blob([new XMLSerializer().serializeToString(clone)], {
    type: 'image/svg+xml;charset=utf-8',
  })
  const svgUrl = URL.createObjectURL(svgBlob)

  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = pixelSize
        canvas.height = pixelSize
        const context = canvas.getContext('2d')
        if (!context) {
          throw new Error('Canvas is not available')
        }
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, pixelSize, pixelSize)
        context.drawImage(image, 0, 0, pixelSize, pixelSize)
        canvas.toBlob((pngBlob) => {
          URL.revokeObjectURL(svgUrl)
          if (!pngBlob) {
            reject(new Error('Failed to create PNG'))
            return
          }
          const pngUrl = URL.createObjectURL(pngBlob)
          const link = document.createElement('a')
          link.href = pngUrl
          link.download = filename
          link.click()
          URL.revokeObjectURL(pngUrl)
          resolve()
        }, 'image/png')
      } catch (error) {
        URL.revokeObjectURL(svgUrl)
        reject(error instanceof Error ? error : new Error('Failed to create PNG'))
      }
    }
    image.onerror = () => {
      URL.revokeObjectURL(svgUrl)
      reject(new Error('Failed to render QR code'))
    }
    image.src = svgUrl
  })
}

export function qrFilenameForTitle(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'event'}-qr.png`
}
