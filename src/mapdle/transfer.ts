/* Moving a streak to another device, as a file.
 *
 * Browsers deliberately do not sync site storage -- Chrome and Edge sync
 * passwords, bookmarks and history, never localStorage -- so a streak is
 * stuck on the device that earned it unless we hand it over ourselves.
 *
 * A file rather than a link: it can be AirDropped, mailed, or dropped in a
 * cloud folder, it survives being passed around without anything re-encoding
 * it, and it is the same shape Flashcard Flurry already uses for backups.
 *
 * Yes, a determined person could hand-edit a 900-day streak into the file.
 * There is no leaderboard, so there is nothing to win by lying to yourself.
 */
/* A type-only import, so this module pulls in nothing at runtime and can be
 * checked on its own by scripts/check-transfer.mts. */
import type { Stats } from './logic'

const FILE_VERSION = 1
const APP = 'mapdle'
/** Mapdle scores out of five pins, so the distribution has five slots. */
const SLOTS = 5

export interface StatsFile {
  app: string
  version: number
  exported: string
  stats: Stats
}

export function statsFilename(now = new Date()): string {
  return `Mapdle-Stats-${now.toISOString().slice(0, 10)}.json`
}

export function statsFileJSON(stats: Stats, now = new Date()): string {
  const payload: StatsFile = {
    app: APP,
    version: FILE_VERSION,
    exported: now.toISOString().slice(0, 10),
    stats,
  }
  return JSON.stringify(payload, null, 2)
}

/** Reads a saved file back. Returns null rather than throwing or half-trusting. */
export function parseStatsFile(text: string): Stats | null {
  try {
    const parsed: unknown = JSON.parse(String(text))
    if (!parsed || typeof parsed !== 'object') return null

    const wrapper = parsed as Partial<StatsFile> & Partial<Stats>
    // Accept the file we write, and also a bare stats object, since someone
    // will eventually paste just the inner part.
    const raw = (wrapper.stats ?? parsed) as Partial<Stats>
    if (wrapper.app !== undefined && wrapper.app !== APP) return null
    if (wrapper.version !== undefined && wrapper.version !== FILE_VERSION) return null
    if (!raw || typeof raw !== 'object') return null

    const distribution = Array.isArray(raw.distribution) ? raw.distribution.map(Number) : null
    if (!distribution || distribution.length !== SLOTS) return null

    const stats: Stats = {
      played: Number(raw.played),
      wins: Number(raw.wins),
      streak: Number(raw.streak),
      maxStreak: Number(raw.maxStreak),
      lastWonDay: Number(raw.lastWonDay),
      lastFinishedDay: Number(raw.lastFinishedDay),
      distribution,
    }

    const numbers = [stats.played, stats.wins, stats.streak, stats.maxStreak,
      stats.lastWonDay, stats.lastFinishedDay, ...distribution]
    if (numbers.some((v) => !Number.isFinite(v) || v < 0)) return null

    // Refuse what is internally impossible rather than storing nonsense.
    if (stats.wins > stats.played) return null
    if (stats.streak > stats.maxStreak) return null
    if (distribution.reduce((a, b) => a + b, 0) > stats.played) return null
    return stats
  } catch {
    return null
  }
}

/** Saves the file to wherever the browser puts downloads. */
export function downloadStats(stats: Stats): void {
  const blob = new Blob([statsFileJSON(stats)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = statsFilename()
  link.click()
  URL.revokeObjectURL(link.href)
}

export function describeStats(st: Stats): string {
  return st.played ? `${st.played} played, best streak ${st.maxStreak}` : 'nothing yet'
}
