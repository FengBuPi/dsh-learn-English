import { complete, parseJson, mentions } from '../adapters/llm.js'
import { ARTICLE_PROMPT_VERSION, SENTENCE_PROMPT_VERSION } from '../adapters/prompts.js'

const SENTENCE_SYSTEM =
  'You are a careful English vocabulary tutor. You only write natural, everyday English and faithful Simplified Chinese translations.'

const ARTICLE_SYSTEM =
  'You are a careful English teacher who writes short, vivid stories that tie vocabulary together. You only write natural English and faithful Simplified Chinese translations.'

function wordLine(entry) {
  const phonetic = entry.p ? ` (/${entry.p}/)` : ''
  return `- ${entry.w}${phonetic}: ${entry.t.replace(/\s*\n\s*/g, '; ')}`
}

export async function generateSentence(ctx, model, entry) {
  const prompt = [
    'Write ONE natural, everyday English sentence (8-16 words) that uses the target word in its most common sense.',
    'The sentence must be concrete and easy to picture, and must contain the target word exactly once, in its base form unless the sentence demands otherwise.',
    'Then give a faithful Simplified Chinese translation of that sentence.',
    '',
    `Target word: ${entry.w}`,
    `Phonetic: /${entry.p || ''}/`,
    `Chinese meaning: ${entry.t}`,
    '',
    'Return ONLY JSON: {"sentence": "...", "translation": "..."}',
  ].join('\n')

  const text = await complete(ctx, model, {
    system: SENTENCE_SYSTEM,
    prompt,
    maxTokens: 400,
    temperature: 0.8,
  })
  const parsed = parseJson(text)
  const sentence = String(parsed.sentence || '').trim()
  const translation = String(parsed.translation || '').trim()
  if (!sentence || !mentions(sentence, entry.w)) {
    throw new Error(`模型生成的例句没有包含 "${entry.w}"，可以再试一次`)
  }
  return { s: sentence, t: translation, promptVersion: SENTENCE_PROMPT_VERSION }
}

export async function generateArticle(ctx, model, entries) {
  const words = entries.slice(0, 30)
  const prompt = [
    'Write a short, coherent story in simple English (about 200 words, A2-B1 level) that naturally uses EVERY word in the list below.',
    'Give the story a small arc: a concrete scene, a turn, and an ending. Keep it readable out loud.',
    'Do not list the words, do not bold them, and do not add headings inside the story.',
    'Then give a faithful Simplified Chinese translation of the whole story, and a short title of 2-5 words.',
    'The story may use other common words freely; the listed words are the ones that must appear.',
    '',
    'Words:',
    words.map(wordLine).join('\n'),
    '',
    'Return ONLY JSON: {"title": "...", "text": "...", "translation": "..."}',
  ].join('\n')

  const text = await complete(ctx, model, {
    system: ARTICLE_SYSTEM,
    prompt,
    maxTokens: 2600,
    temperature: 0.85,
  })
  const parsed = parseJson(text)
  const story = String(parsed.text || '').trim()
  const title = String(parsed.title || '').trim() || 'Today'
  const translation = String(parsed.translation || '').trim()
  if (!story) throw new Error('模型没有返回文章正文')

  const missing = words.filter(entry => !mentions(story, entry.w)).map(entry => entry.w)
  return {
    title,
    text: story,
    translation,
    words: words.map(entry => entry.w),
    missing,
    promptVersion: ARTICLE_PROMPT_VERSION,
  }
}
