import { brief } from '../adapters/bank.js'
import { ARTICLE_PROMPT_VERSION, SENTENCE_PROMPT_VERSION } from '../adapters/prompts.js'
import { dayItems, itemDone } from '../domain/day.js'

/**
 * Turn stored records into the payload the sidebar consumes. This is pure: all
 * I/O and clock reads happen in the service that calls it.
 */
export function buildState({
  settings,
  day,
  bank,
  progress,
  sentences,
  streaks,
  model,
  generationError = null,
  now = Date.now(),
}) {
  const items = dayItems(day)
  const entries = items.map(({ word, kind, item }) => {
    const entry = bank.byWord.get(word)
    return {
      ...(entry ? brief(entry) : { w: word, p: '', t: '', g: '', f: 0, b: 0 }),
      kind,
      recognised: Boolean(item?.recognised),
      spelled: Boolean(item?.spelled),
      wrong: item?.wrong || 0,
      recognitionOnly: Boolean(item?.recognitionOnly),
      sentence: sentences[word]?.promptVersion === SENTENCE_PROMPT_VERSION ? sentences[word] : null,
    }
  })
  const doneCount = items.filter(entry => itemDone(entry.item)).length
  const due = Object.values(progress).filter(state => state?.due && Date.parse(state.due) <= now).length

  return {
    ok: true,
    dayKey: day.key,
    settings,
    bankMeta: bank.meta,
    streaks,
    stats: { learned: Object.keys(progress).length, due },
    model,
    today: {
      key: day.key,
      total: entries.length,
      doneCount,
      completed: Boolean(day.completed),
      entries,
      article: day.article?.promptVersion === ARTICLE_PROMPT_VERSION ? day.article : null,
    },
    generationError,
  }
}
