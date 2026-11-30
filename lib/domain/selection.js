/** Pure word-list selection. The bank is a read-only adapter value. */

/** Frequency rank: lower is more common; unranked words sort last. */
export function rank(entry) {
  return entry.f || entry.b || 1e7
}

/**
 * Pick `count` unseen words from a tag list, most frequent first. A word that
 * appears in `progress` has already been introduced to the learner.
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
  const nowMs = now instanceof Date ? now.getTime() : Number(now)
  const due = []
  for (const [word, state] of Object.entries(progress)) {
    if (!state?.due) continue
    const dueAt = Date.parse(state.due)
    if (!Number.isFinite(dueAt) || dueAt > nowMs) continue
    const entry = bank.byWord.get(word)
    if (!entry) continue
    due.push({ entry, due: dueAt })
  }
  due.sort((a, b) => a.due - b.due)
  return due.slice(0, limit).map(item => item.entry)
}
