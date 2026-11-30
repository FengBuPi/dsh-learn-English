import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const BANK_URL = new URL('../../data/words.json', import.meta.url)

let bankPromise

/** Load and index the bundled word bank once per process. */
export function loadBank() {
  if (!bankPromise) {
    bankPromise = readFile(fileURLToPath(BANK_URL), 'utf8').then(raw => {
      const data = JSON.parse(raw)
      const byWord = new Map()
      const byTag = Object.fromEntries(Object.keys(data.meta).map(tag => [tag, []]))
      for (const entry of data.words) {
        byWord.set(entry.w, entry)
        for (const tag of entry.g.split(' ')) {
          if (byTag[tag]) byTag[tag].push(entry)
        }
      }
      return { version: data.version, meta: data.meta, byWord, byTag }
    })
  }
  return bankPromise
}

/** Compact shape handed to the browser. */
export function brief(entry) {
  return {
    w: entry.w,
    p: entry.p,
    t: entry.t,
    g: entry.g,
    f: entry.f,
    b: entry.b,
  }
}
