/* Round-trip check for the stats transfer link.
 *
 *   node --experimental-strip-types scripts/check-transfer.mts
 *
 * Mapdle has no test runner, so this is a standalone script rather than a
 * suite. It covers the part worth covering: that a link survives the trip,
 * and that a malformed or impossible one is refused rather than stored.
 */
import assert from 'node:assert/strict'
import { decodeStats, encodeStats } from '../src/mapdle/transfer.ts'

const sample = {
  played: 32, wins: 31, streak: 31, maxStreak: 31,
  lastWonDay: 33, lastFinishedDay: 33, distribution: [1, 13, 12, 6, 0],
}

const back = decodeStats(encodeStats(sample))
assert.deepEqual(back, sample, 'a round trip changed the stats')

// a whole link, not just the bare token
assert.deepEqual(
  decodeStats(`https://geographygym.com/mapdle/?s=${encodeStats(sample)}`),
  sample, 'pasting the whole link did not work')

// and with something after it, the way a chat app can mangle a paste
assert.deepEqual(
  decodeStats(`?s=${encodeStats(sample)}&utm=x`), sample, 'a trailing parameter broke it')

for (const [label, bad] of [
  ['empty', ''],
  ['not base64', '!!!!'],
  ['not an array', btoa('{"a":1}')],
  ['wrong version', btoa(JSON.stringify([9, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0]))],
  ['wrong length', btoa(JSON.stringify([1, 1, 1, 1, 1, 1, 1]))],
  ['negative', btoa(JSON.stringify([1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]))],
  ['more wins than games', btoa(JSON.stringify([1, 2, 5, 1, 1, 1, 1, 0, 0, 0, 0, 0]))],
  ['streak above best', btoa(JSON.stringify([1, 5, 5, 9, 2, 1, 1, 0, 0, 0, 0, 0]))],
  ['distribution exceeds games', btoa(JSON.stringify([1, 2, 2, 1, 1, 1, 1, 9, 9, 0, 0, 0]))],
] as const) {
  assert.equal(decodeStats(bad), null, `accepted a ${label} token`)
}

console.log('transfer: round trip and 9 rejections all pass')
