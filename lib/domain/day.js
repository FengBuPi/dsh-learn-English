/**
 * Pure day-record helpers. A day record is the durable snapshot of one
 * learning day: its new words, its due reviews, and a small per-word item.
 */

/** Words in presentation order: new words first, then reviews, without duplicates. */
export function dayWords(day) {
  const seen = new Set()
  const words = []
  for (const word of [...(day.newWords || []), ...(day.reviews || [])]) {
    if (!word || seen.has(word)) continue
    seen.add(word)
    words.push(word)
  }
  return words
}

/** One entry per visible word, with its kind and current item state. */
export function dayItems(day) {
  const newWords = new Set(day.newWords || [])
  return dayWords(day).map(word => ({
    word,
    kind: newWords.has(word) ? 'new' : 'review',
    item: day.items?.[word] || null,
  }))
}

/** Recognition-only reviews only need recognition; everything else needs both steps. */
export function itemDone(item) {
  if (!item) return false
  if (item.recognitionOnly) return Boolean(item.recognised)
  return Boolean(item.recognised && item.spelled)
}

/** Recompute `day.completed` from its items. Mutates the passed record intentionally. */
export function syncCompleted(day) {
  const items = dayItems(day)
  const done = items.filter(entry => itemDone(entry.item)).length
  day.completed = items.length > 0 && done === items.length
  return day
}

/** Build a brand-new day record; `now` is used only for the display timestamp. */
export function createDay({ key, newWords, reviews, items, now = new Date() }) {
  return {
    key,
    createdAt: now.toISOString(),
    newWords,
    reviews,
    items,
    article: null,
    completed: false,
  }
}
