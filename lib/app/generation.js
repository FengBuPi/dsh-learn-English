import { generateArticle as defaultGenerateArticle, generateSentence as defaultGenerateSentence } from './generate.js'
import { resolveModel } from '../adapters/llm.js'
import { ARTICLE_PROMPT_VERSION, SENTENCE_PROMPT_VERSION } from '../adapters/prompts.js'
import { loadBank } from '../adapters/bank.js'

function noModel() {
  return new Error('还没有可用的模型，请先在 DSH 里配置模型')
}

export class GenerationService {
  constructor({
    ctx,
    store,
    settings,
    ensureDay,
    clock = () => new Date(),
    bank = loadBank,
    generationErrors = new Map(),
    generateSentence = defaultGenerateSentence,
    generateArticle = defaultGenerateArticle,
  }) {
    this.ctx = ctx
    this.store = store
    this.settings = settings
    this.ensureDay = ensureDay
    this.clock = clock
    this.bank = bank
    this.generationErrors = generationErrors
    this.generateSentence = generateSentence
    this.generateArticle = generateArticle
    this.sentenceJobs = new Map()
    this.articleJobs = new Map()
  }

  async sentence(word, force = false) {
    const bank = await this.bank()
    const entry = word ? bank.byWord.get(word) : null
    if (!entry) throw Object.assign(new Error('词库里没有这个词'), { statusCode: 404 })

    const cache = await this.store.read('cache/sentences.json', () => ({}))
    if (!force && cache[word]?.promptVersion === SENTENCE_PROMPT_VERSION) {
      return { ok: true, sentence: cache[word], cached: true }
    }

    if (!this.sentenceJobs.has(word)) {
      const job = (async () => {
        const settings = await this.settings.read()
        const model = resolveModel(this.ctx, settings)
        if (!model) throw noModel()
        const result = await this.generateSentence(this.ctx, model, entry)
        await this.store.update('cache/sentences.json', () => ({}), cache => {
          cache[word] = result
          return cache
        })
        this.generationErrors.delete(`sentence:${word}`)
        return result
      })()
        .catch(error => {
          this.generationErrors.set(`sentence:${word}`, error.message)
          throw error
        })
        .finally(() => this.sentenceJobs.delete(word))
      this.sentenceJobs.set(word, job)
    }

    const sentence = await this.sentenceJobs.get(word)
    return { ok: true, sentence, cached: false }
  }

  async article(force = false) {
    const day = await this.ensureDay()
    const key = day.key
    if (!force && day.article?.promptVersion === ARTICLE_PROMPT_VERSION) {
      return { ok: true, article: day.article, cached: true }
    }
    if (day.newWords.length === 0 && day.reviews.length === 0) throw new Error('今天的词单是空的')

    let job = this.articleJobs.get(key)
    if (!job) {
      job = (async () => {
        const settings = await this.settings.read()
        const bank = await this.bank()
        const model = resolveModel(this.ctx, settings)
        if (!model) throw noModel()
        const words = day.newWords.length >= 3 ? day.newWords : [...day.newWords, ...day.reviews]
        const entries = words.map(word => bank.byWord.get(word)).filter(Boolean)
        const result = await this.generateArticle(this.ctx, model, entries)
        // Capture the day key at request time. If generation crosses 04:00, the
        // article must still belong to the day the learner started it on.
        const fresh = await this.store.update(`days/${key}.json`, () => null, day => {
          if (!day) throw new Error('这一天的词单已经被清理了')
          day.article = { ...result, createdAt: this.clock().toISOString(), model: model.model }
          return day
        })
        this.generationErrors.delete(`article:${key}`)
        return fresh.article
      })()
        .catch(error => {
          this.generationErrors.set(`article:${key}`, error.message)
          throw error
        })
        .finally(() => {
          this.articleJobs.delete(key)
        })
      this.articleJobs.set(key, job)
    }

    const article = await job
    return { ok: true, article, cached: false }
  }
}
