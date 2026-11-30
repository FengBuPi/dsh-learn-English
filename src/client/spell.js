export function splitBlank(sentence, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`\\b${escaped}\\b`, 'i').exec(sentence)
  if (!match) return [{ text: sentence }]
  return [
    { text: sentence.slice(0, match.index) },
    { blank: true },
    { text: sentence.slice(match.index + match[0].length) },
  ]
}

export function blankWidth(word) {
  return `${Math.max(4, Math.min(16, word.length + 1))}ch`
}

export function buildQueue(entries) {
  return entries.filter(entry => !entry.spelled && !entry.recognitionOnly).map(entry => entry.w)
}

export function ratingFor(attempts, hint) {
  return attempts === 0 && hint === 0 ? 3 : 2
}

export function moveQueueAfterKnown(queue, index, word) {
  const position = queue.indexOf(word)
  if (position < 0) return { queue, index }
  return {
    queue: queue.filter(item => item !== word),
    index: position < index ? index - 1 : index,
  }
}
