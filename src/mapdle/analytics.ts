// Anonymous usage counts (Umami). Never blocks or breaks the game: if analytics is blocked or offline, nothing happens.
type Data = Record<string, string | number>
/* Counts that are about what the player did in the interface rather than how
 * the puzzle went, so a practice round should still report them. track() below
 * deliberately sends nothing from a practice round or a replay, which is right
 * for results -- a tutorial must not dilute the win rate -- but would also
 * silence "someone opened the guide", which is the thing we want to know most
 * about a page that is no longer counted on its own. */
export function trackInfo(name: string, data?: Data): void {
  try {
    ;(window as unknown as { umami?: { track: (n: string, d?: Data) => void } }).umami?.track(name, data)
  } catch { /* analytics is optional */ }
}

export function track(name: string, data?: Data): void {
  try { if (/[?&](practice|replay)(=|&|$)/.test(window.location.search)) return } catch { /* ignore */ } // practice rounds and replays are not counted
  try {
    ;(window as unknown as { umami?: { track: (n: string, d?: Data) => void } }).umami?.track(name, data)
  } catch { /* analytics is optional */ }
}
