const EVENT_ID_PATTERN =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

/**
 * Extract an event's `public_id` (UUID) from anything a guest might provide:
 * a bare id, an `/e/<id>` path, or a full event URL from a QR code or share
 * link (any origin). Returns the lowercased id, or `null` if none is found.
 */
export function parseEventJoinInput(value: string): string | null {
  const match = value.trim().match(EVENT_ID_PATTERN)
  return match ? match[0].toLowerCase() : null
}
