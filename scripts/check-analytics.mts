/* The privacy page and the script tags have to agree.
 *
 *   npx tsx scripts/check-analytics.mts
 *
 * Mapdle is counted; nothing else is. That is a promise the privacy page
 * makes in so many words, and it is undone by adding one script tag to one
 * page -- which is exactly how the page came to overstate things before.
 */
import { readFileSync, globSync } from 'node:fs'
import assert from 'node:assert/strict'

const TAG = /cloud\.umami\.is\/script\.js/
const read = (p: string) => readFileSync(p, 'utf8')

const pages = globSync('{index.html,app/index.html,mapdle/index.html,public/**/index.html}')
assert.ok(pages.length > 5, `only found ${pages.length} pages; has the layout moved?`)

const tracked = pages.filter((p) => TAG.test(read(p)))
assert.deepEqual(tracked, ['mapdle/index.html'],
  `the privacy page says only the game is counted, but the tag is on: ${tracked.join(', ')}`)

const privacy = read('public/privacy/index.html')
assert.ok(!/The website and Mapdle use Umami/.test(privacy),
  'the privacy page still says the whole website is counted')
assert.match(privacy, /No other page carries it/,
  'the privacy page no longer says that only the game is counted')
assert.match(privacy, /flashcardflurry\.com/,
  'the privacy page does not disclose that the Umami website is shared with Matchdle')

/* Counts are about the puzzle, never the player. */
const mapdle = read('src/mapdle/Mapdle.tsx')
for (const banned of ['localStorage', 'identify(']) {
  const calls = [...mapdle.matchAll(/track(?:Info)?\('[^']*',\s*\{([^}]*)\}/g)].map((m) => m[1])
  for (const payload of calls) {
    assert.ok(!payload.includes(banned), `an analytics event carries ${banned}: {${payload.trim()}}`)
  }
}

console.log(`analytics: ${pages.length} pages checked, tag on ${tracked.join(', ')} only`)
