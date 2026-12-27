/**
 * Room code normalization & shareable invite link helpers (Home / Lobby).
 */

const MIN_CODE_LEN = 4
const MAX_CODE_LEN = 6

/** Half-width alphanumerics only; converts full-width (全角) common on JP keyboards. */
export function normalizeRoomCode(raw: string): string {
  const half = raw.replace(/[Ａ-Ｚａ-ｚ０-９]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
  )
  return half.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, MAX_CODE_LEN)
}

/** True when normalized code has enough characters to attempt join. */
export function isJoinableRoomCode(raw: string): boolean {
  return normalizeRoomCode(raw).length >= MIN_CODE_LEN
}

/**
 * Extract an invite room code from Vue Router query (`?code=AB7KQ2` or `?join=AB7KQ2`).
 */
export function extractInviteCodeFromQuery(
  query: Record<string, unknown>,
): string | null {
  const raw = query.code ?? query.join
  const first = Array.isArray(raw) ? raw[0] : raw
  if (typeof first !== 'string') return null
  const normalized = normalizeRoomCode(first)
  return normalized.length >= MIN_CODE_LEN ? normalized : null
}

/**
 * Build a shareable invite URL pointing to the home page with `?code=XXXXXX`.
 */
export function buildInviteUrl(roomCode: string, origin?: string): string {
  const normalized = normalizeRoomCode(roomCode)
  const base =
    origin !== undefined
      ? origin.replace(/\/+$/, '')
      : typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin.replace(/\/+$/, '')
        : ''
  if (!normalized) return base ? `${base}/` : '/'
  return `${base}/?code=${encodeURIComponent(normalized)}`
}

/** True when Web Share API is available (mostly mobile browsers). */
export function canNativeShare(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function'
  )
}
