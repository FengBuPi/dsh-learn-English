import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const BANK_URL = new URL('../data/words.json', import.meta.url)

let bankPromise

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

export function rank(entry) {
  return entry.f || entry.b || 1e7
}

/**
 * Pick `count` unseen words from a tag list, most frequent first.
 * `progress` is the per-word FSRS state map; any word present there is already known to the learner.
 */
export function pickNewWords(bank, tag, progress, count) {
  const list = bank.byTag[tag] || []
  const picked = []
  for (const entry of list) {
    if (picked.length >= count) break
    if (progress[entry.w]) continue
    picked.push(entry)
  }
  return picked
}

/** Due words, oldest due first. Known words come back for recognition only, so they count too. */
export function pickDueWords(bank, progress, now, limit) {
  const due = []
  for (const [word, state] of Object.entries(progress)) {
    if (!state || !state.due) continue
    if (Date.parse(state.due) > now.getTime()) continue
    const entry = bank.byWord.get(word)
    if (!entry) continue
    due.push({ entry, due: Date.parse(state.due) })
  }
  due.sort((a, b) => a.due - b.due)
  return due.slice(0, limit).map(item => item.entry)
}
