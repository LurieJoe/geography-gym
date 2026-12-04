/* Moving a streak to another device.
 *
 * Browsers deliberately do not sync site storage -- Chrome and Edge sync
 * passwords, bookmarks and history, never localStorage -- so a streak is
 * stuck on the device that earned it unless we hand it over ourselves.
 *
 * This packs the stats into a token on a link. No account, no server: the
 * numbers travel inside the URL the player sends to themselves.
 *
 * Yes, a determined person could hand-craft a 900-day streak. There is no
 * leaderboard, so there is nothing to win by lying to yourself.
 */
/* A type-only import, so this module pulls in nothing at runtime and can be
 * checked on its own by scripts/check-transfer.mts. */
import type { Stats } from './logic'

const TRANSFER_V = 1
/** version + six scalars + five distribution slots */
const PACKED_LENGTH = 12

/** base64url, so it survives a chat app, a mail client or an address bar. */
function toToken(json: string): string {
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function encodeStats(st: Stats): string {
  const packed = [TRANSFER_V, st.played, st.wins, st.streak, st.maxStreak,
    st.lastWonDay, st.lastFinishedDay, ...st.distribution]
  return toToken(JSON.stringify(packed))
}

export function decodeStats(text: string): Stats | null {
  try {
    const raw = String(text).trim()
    // Accept a whole link or the bare code, since people paste both.
    const token = raw.includes('s=') ? raw.split('s=').pop()!.split(/[&#\s]/)[0] : raw
    const packed = JSON.parse(atob(token.replace(/-/g, '+').replace(/_/g, '/')))
    if (!Array.isArray(packed) || packed[0] !== TRANSFER_V || packed.length !== PACKED_LENGTH) return null

    const n = packed.map(Number)
    if (n.some((v) => !Number.isFinite(v) || v < 0)) return null

    const st: Stats = {
      played: n[1], wins: n[2], streak: n[3], maxStreak: n[4],
      lastWonDay: n[5], lastFinishedDay: n[6], distribution: n.slice(7, 12),
    }
    // Reject what is internally impossible rather than storing nonsense.
    if (st.wins > st.played) return null
    if (st.streak > st.maxStreak) return null
    if (st.distribution.reduce((a, b) => a + b, 0) > st.played) return null
    return st
  } catch {
    return null
  }
}

export function transferLink(st: Stats): string {
  try {
    return `${window.location.origin}${window.location.pathname}?s=${encodeStats(st)}`
  } catch {
    return ''
  }
}

/** The stats carried in by the address bar, if any and if they make sense. */
export function readIncoming(): Stats | null {
  try {
    const token = new URLSearchParams(window.location.search).get('s')
    return token ? decodeStats(token) : null
  } catch {
    return null
  }
}

/** Takes the token back out of the address bar once it has been dealt with. */
export function clearIncoming(): void {
  try {
    window.history.replaceState(null, '', window.location.pathname)
  } catch { /* no address bar to tidy */ }
}

export function describeStats(st: Stats): string {
  return st.played ? `${st.played} played, best streak ${st.maxStreak}` : 'nothing yet'
}
