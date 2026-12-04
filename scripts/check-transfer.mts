/* Checks for the Mapdle stats file.
 *
 *   npm run check:transfer
 *
 * Mapdle has no test runner, so this is a standalone script. It covers the
 * part worth covering: that a saved file loads back unchanged, and that a
 * wrong or impossible one is refused rather than stored.
 */
import assert from 'node:assert/strict'
import { parseStatsFile, statsFileJSON, statsFilename } from '../src/mapdle/transfer.ts'

const sample = {
  played: 32, wins: 31, streak: 31, maxStreak: 31,
  lastWonDay: 33, lastFinishedDay: 33, distribution: [1, 13, 12, 6, 0],
}

assert.deepEqual(parseStatsFile(statsFileJSON(sample)), sample, 'a saved file did not load back')
assert.equal(statsFilename(new Date('2026-12-04T09:00:00Z')), 'Mapdle-Stats-2026-12-04.json')

// the inner object on its own, since someone will paste just that
assert.deepEqual(parseStatsFile(JSON.stringify(sample)), sample, 'a bare stats object was refused')

// a file from a future version, or another app, is not ours to read
assert.equal(parseStatsFile(JSON.stringify({ app: 'mapdle', version: 2, stats: sample })), null,
  'read a file from a version it does not know')
assert.equal(parseStatsFile(JSON.stringify({ app: 'matchdle', version: 1, stats: sample })), null,
  'read another app’s file')

const broken = (changes: Record<string, unknown>) =>
  JSON.stringify({ app: 'mapdle', version: 1, stats: { ...sample, ...changes } })

for (const [label, text] of [
  ['empty', ''],
  ['not JSON', '{nope'],
  ['not an object', '42'],
  ['no distribution', broken({ distribution: undefined })],
  ['four slots, not five', broken({ distribution: [1, 2, 3, 4] })],
  ['a negative count', broken({ played: -1 })],
  ['a missing number', broken({ wins: undefined })],
  ['more wins than games', broken({ played: 2, wins: 5 })],
  ['a streak above the best', broken({ streak: 99 })],
  ['a distribution beyond the games played', broken({ played: 2, distribution: [9, 9, 0, 0, 0] })],
] as const) {
  assert.equal(parseStatsFile(text), null, `accepted ${label}`)
}

console.log('stats file: round trip, filename, and 10 rejections all pass')
