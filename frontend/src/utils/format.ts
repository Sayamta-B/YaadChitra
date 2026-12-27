const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const

/** Human-readable file size, e.g. `1.5 KB`. Negative/invalid input is `0 B`. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B'
  }

  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < FILE_SIZE_UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  const formatted =
    unitIndex === 0 ? String(Math.round(value)) : value.toFixed(1)
  return `${formatted} ${FILE_SIZE_UNITS[unitIndex]}`
}
