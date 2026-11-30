import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs/promises'

import { JsonStore, DEFAULT_SETTINGS, TAGS, COUNTS, dataDir, dayKeyOf, shiftDayKey } from './store.js'
import { loadBank, brief, pickNewWords, pickDueWords } from './words.js'
import { review, fromCard, Rating, createEmptyCard } from './fsrs.js'
import { resolveModel, complete } from './llm.js'
import { generateSentence, generateArticle } from './generate.js'

const KNOWN_INTERVAL_DAYS = 30
const DAY_FILE_KEEP = 400

class Mutex {
  constructor() {
    this.tail = Promise.resolve()
  }

  run(fn) {
    const result = this.tail.then(fn, fn)
    this.tail = result.then(
      () => undefined,
      () => undefined,
    )
    return result
  }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function bad(message, status = 400) {
  return json({ ok: false, error: message }, status)
}

function expandHome(target) {
  if (!target) return target
  if (target === '~') return os.homedir()
  if (target.startsWith('~/')) return path.join(os.homedir(), target.slice(2))
  return target
}

export class EnglishApi {
  constructor(ctx) {
    this.ctx = ctx
    this.store = new JsonStore()
    this.mutex = new Mutex()
    this.sentenceJobs = new Map()
    this.articleJob = null
    this.lastGenerationError = null
  }

  // ---------------------------------------------------------------- routing

  async handle(request) {
    const url = new URL(request.url)
    const route = url.pathname.replace(/^\/english\/api/, '') || '/'
    try {
      if (request.method === 'GET') {
        if (route === '/state') return json(await this.state())
        if (route === '/wrongbook') return json({ ok: true, words: await this.wrongbook() })
      }
      if (request.method === 'POST') {
        const body = await this.body(request)
        if (route === '/settings') return json(await this.updateSettings(body))
        if (route === '/recognised') return json(await this.markRecognised(body.word))
        if (route === '/known') return json(await this.markKnown(body.word))
        if (route === '/grade') return json(await this.grade(body.word, Number(body.rating)))
        if (route === '/sentence') return json(await this.sentence(body.word))
        if (route === '/article') return json(await this.article(Boolean(body.force)))
        if (route === '/export') return json(await this.exportDay(body.dir))
      }
      return bad(`未知接口 ${request.method} ${route}`, 404)
    } catch (error) {
      const status = error.statusCode || 500
      if (status >= 500) this.ctx.logger?.warn?.(`[learn-english] ${request.method} ${route}: ${error.stack || error.message}`)
      return bad(error.message || '出错了', status)
    }
  }

  /**
   * WebRoute adaptor: the resource route only answers GET/HEAD, so mutations come
   * in through a plain node handler that we translate into a Fetch Request.
   */
  async handleNode(req, res) {
    try {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const text = Buffer.concat(chunks).toString('utf8')
      const url = new URL(req.url || '/', 'http://localhost')
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : text,
      })
      const response = await this.handle(request)
      const headers = Object.fromEntries(response.headers)
      res.writeHead(response.status, headers)
      const payload = Buffer.from(await response.arrayBuffer())
      res.end(payload)
    } catch (error) {
      this.ctx.logger?.warn?.(`[learn-english] ${req.method} ${req.url}: ${error.stack || error.message}`)
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ ok: false, error: error.message || '出错了' }))
    }
  }

  async body(request) {
    const text = await request.text()
    if (!text) return {}
    try {
      return JSON.parse(text)
    } catch {
      throw Object.assign(new Error('请求体不是合法 JSON'), { statusCode: 400 })
    }
  }

  // --------------------------------------------------------------- settings

  async settings() {
    const stored = await this.store.read('settings.json', () => ({ ...DEFAULT_SETTINGS }))
    return { ...DEFAULT_SETTINGS, ...stored }
  }

  async updateSettings(patch = {}) {
    const next = await this.settings()
    if (patch.dailyCount !== undefined) {
      const count = Number(patch.dailyCount)
      if (!COUNTS.includes(count)) throw Object.assign(new Error('每日词数只能是 10 / 20 / 30 / 50'), { statusCode: 400 })
      next.dailyCount = count
    }
    if (patch.tag !== undefined) {
      if (!TAGS.includes(patch.tag)) throw Object.assign(new Error('未知词库范围'), { statusCode: 400 })
      next.tag = patch.tag
    }
    if (patch.accent !== undefined) {
      if (!['en-US', 'en-GB'].includes(patch.accent)) throw Object.assign(new Error('只支持英音或美音'), { statusCode: 400 })
      next.accent = patch.accent
    }
    if (patch.retention !== undefined) {
      next.retention = Math.min(0.95, Math.max(0.8, Number(patch.retention) || 0.9))
    }
    if (patch.provider !== undefined) next.provider = patch.provider || null
    if (patch.model !== undefined) next.model = patch.model || null
    if (patch.exportDir !== undefined) next.exportDir = String(patch.exportDir || '')
    await this.store.write('settings.json', next)
    return { ok: true, settings: next, state: await this.state() }
  }

  // ------------------------------------------------------------------- days

  async ensureDay() {
    const key = dayKeyOf()
    const existing = await this.store.read(`days/${key}.json`, () => null)
    if (existing) return existing
    // Callers already serialise through `this.mutex`; taking it again here would
    // deadlock (the outer run is waiting on this promise). A shared in-flight
    // promise keeps concurrent first requests from building two day files.
    if (!this.dayJob) {
      this.dayJob = this.createDay(key).finally(() => {
        this.dayJob = null
      })
    }
    return this.dayJob
  }

  async createDay(key) {
    const settings = await this.settings()
    const bank = await loadBank()
    const progress = await this.store.read('progress.json', () => ({}))
    const now = new Date()
    const reviewEntries = pickDueWords(bank, progress, now, settings.dailyCount * 2)
    const newEntries = pickNewWords(bank, settings.tag, progress, settings.dailyCount)

    const items = {}
    for (const entry of newEntries) {
      items[entry.w] = { recognised: false, spelled: false, wrong: 0, recognitionOnly: false }
    }
    for (const entry of reviewEntries) {
      if (items[entry.w]) continue
      const known = Boolean(progress[entry.w]?.known)
      items[entry.w] = { recognised: false, spelled: known, wrong: 0, recognitionOnly: known }
    }

    const day = {
      key,
      createdAt: now.toISOString(),
      newWords: newEntries.map(entry => entry.w),
      reviews: reviewEntries.map(entry => entry.w),
      items,
      article: null,
      completed: false,
    }
    await this.store.write(`days/${key}.json`, day)
    await this.pruneDays()
    return day
  }

  async pruneDays() {
    const files = await this.store.list('days')
    const sorted = files.filter(name => /^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort()
    for (const name of sorted.slice(0, Math.max(0, sorted.length - DAY_FILE_KEEP))) {
      await fs.rm(this.store.file(`days/${name}`), { force: true })
      this.store.cache.delete(`days/${name}`)
    }
  }

  async saveDay(day) {
    const total = this.dayItems(day).length
    const done = this.dayItems(day).filter(item => this.itemDone(item)).length
    day.completed = total > 0 && done === total
    await this.store.write(`days/${day.key}.json`, day)
    return day
  }

  dayItems(day) {
    const words = [...day.newWords, ...day.reviews]
    return words.map(word => ({ word, kind: day.newWords.includes(word) ? 'new' : 'review', item: day.items[word] }))
  }

  itemDone({ item }) {
    if (!item) return false
    if (item.recognitionOnly) return Boolean(item.recognised)
    return Boolean(item.recognised && item.spelled)
  }

  // ------------------------------------------------------------------ state

  async state() {
    const settings = await this.settings()
    const day = await this.ensureDay()
    const bank = await loadBank()
    const progress = await this.store.read('progress.json', () => ({}))
    const sentences = await this.store.read('cache/sentences.json', () => ({}))
    const now = Date.now()

    const entries = this.dayItems(day).map(({ word, kind, item }) => {
      const entry = bank.byWord.get(word)
      return {
        ...(entry ? brief(entry) : { w: word, p: '', t: '', g: '', f: 0, b: 0 }),
        kind,
        recognised: Boolean(item?.recognised),
        spelled: Boolean(item?.spelled),
        wrong: item?.wrong || 0,
        recognitionOnly: Boolean(item?.recognitionOnly),
        sentence: sentences[word] || null,
      }
    })

    const doneCount = this.dayItems(day).filter(item => this.itemDone(item)).length
    const due = Object.values(progress).filter(state => state?.due && Date.parse(state.due) <= now).length

    return {
      ok: true,
      dayKey: day.key,
      settings,
      bankMeta: bank.meta,
      streaks: await this.streak(),
      stats: { learned: Object.keys(progress).length, due },
      model: this.modelInfo(settings),
      today: {
        key: day.key,
        total: entries.length,
        doneCount,
        completed: Boolean(day.completed),
        entries,
        article: day.article,
      },
      generationError: this.lastGenerationError,
    }
  }

  modelInfo(settings) {
    const model = resolveModel(this.ctx, settings)
    return model ? { ready: true, provider: model.provider, model: model.model } : { ready: false }
  }

  async streak() {
    const files = await this.store.list('days')
    const done = new Set(
      files
        .filter(name => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
        .map(name => name.slice(0, 10)),
    )
    const completed = new Set()
    for (const key of done) {
      const day = await this.store.read(`days/${key}.json`, () => null)
      if (day?.completed) completed.add(key)
    }
    let cursor = dayKeyOf()
    if (!completed.has(cursor)) cursor = shiftDayKey(cursor, -1)
    let streak = 0
    while (completed.has(cursor)) {
      streak += 1
      cursor = shiftDayKey(cursor, -1)
    }
    return { current: streak, todayDone: completed.has(dayKeyOf()) }
  }

  // ---------------------------------------------------------------- actions

  async markRecognised(word) {
    return this.mutex.run(async () => {
      const day = await this.ensureDay()
      if (!word || !day.items[word]) throw Object.assign(new Error('这个词不在今天的词单里'), { statusCode: 404 })
      day.items[word].recognised = true
      await this.saveDay(day)
      return this.state()
    })
  }

  async markKnown(word) {
    return this.mutex.run(async () => {
      const day = await this.ensureDay()
      if (!word || !day.items[word]) throw Object.assign(new Error('这个词不在今天的词单里'), { statusCode: 404 })
      const settings = await this.settings()
      const progress = await this.store.read('progress.json', () => ({}))
      const now = new Date()
      const previous = progress[word] || {}
      progress[word] = {
        due: new Date(now.getTime() + KNOWN_INTERVAL_DAYS * 86400_000).toISOString(),
        s: KNOWN_INTERVAL_DAYS,
        d: 5,
        elapsed_days: 0,
        scheduled_days: KNOWN_INTERVAL_DAYS,
        reps: previous.reps || 0,
        lapses: previous.lapses || 0,
        state: 2,
        last: now.toISOString(),
        known: true,
        wrong: previous.wrong || 0,
      }
      await this.store.write('progress.json', progress)
      day.items[word].recognised = true
      day.items[word].spelled = true
      day.items[word].recognitionOnly = true
      await this.saveDay(day)
      return this.state()
    })
  }

  async grade(word, rating) {
    if (![1, 2, 3, 4].includes(rating)) throw Object.assign(new Error('评级必须是 1-4'), { statusCode: 400 })
    return this.mutex.run(async () => {
      const day = await this.ensureDay()
      let item = word ? day.items[word] : null
      if (!item && word) {
        // Retraining a wrong-book word that is not part of today's list: accept it
        // so the word can still advance its schedule, without changing today's total.
        const bank = await loadBank()
        if (!bank.byWord.has(word)) throw Object.assign(new Error('词库里没有这个词'), { statusCode: 404 })
        item = day.items[word] = { recognised: true, spelled: false, wrong: 0, recognitionOnly: false }
      }
      if (!item) throw Object.assign(new Error('这个词不在今天的词单里'), { statusCode: 404 })
      const settings = await this.settings()
      const progress = await this.store.read('progress.json', () => ({}))
      const now = new Date()

      const card = fromCard(review(progress[word], rating, settings.retention, now))
      const previous = progress[word] || {}
      progress[word] = {
        ...card,
        known: false,
        wrong: (previous.wrong || 0) + (rating === 1 ? 1 : 0),
        lastRating: rating,
      }
      await this.store.write('progress.json', progress)

      if (rating === 1) {
        item.wrong = (item.wrong || 0) + 1
        item.spelled = false
      } else {
        item.spelled = true
        item.recognised = true
      }
      await this.saveDay(day)
      return this.state()
    })
  }

  // ------------------------------------------------------------- generation

  async sentence(word) {
    const bank = await loadBank()
    const entry = word ? bank.byWord.get(word) : null
    if (!entry) throw Object.assign(new Error('词库里没有这个词'), { statusCode: 404 })

    const cache = await this.store.read('cache/sentences.json', () => ({}))
    if (cache[word]) return { ok: true, sentence: cache[word], cached: true }

    if (!this.sentenceJobs.has(word)) {
      const job = (async () => {
        const settings = await this.settings()
        const model = resolveModel(this.ctx, settings)
        if (!model) throw new Error('还没有可用的模型，请先在 DSH 里配置模型')
        const result = await generateSentence(this.ctx, model, entry)
        const fresh = await this.store.read('cache/sentences.json', () => ({}))
        fresh[word] = result
        await this.store.write('cache/sentences.json', fresh)
        this.lastGenerationError = null
        return result
      })()
        .catch(error => {
          this.lastGenerationError = error.message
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
    if (!force && day.article) return { ok: true, article: day.article, cached: true }
    if (day.newWords.length === 0 && day.reviews.length === 0) throw new Error('今天的词单是空的')

    if (!this.articleJob) {
      this.articleJob = (async () => {
        const settings = await this.settings()
        const bank = await loadBank()
        const model = resolveModel(this.ctx, settings)
        if (!model) throw new Error('还没有可用的模型，请先在 DSH 里配置模型')
        const words = day.newWords.length >= 3 ? day.newWords : [...day.newWords, ...day.reviews]
        const entries = words.map(word => bank.byWord.get(word)).filter(Boolean)
        const result = await generateArticle(this.ctx, model, entries)
        const fresh = await this.ensureDay()
        fresh.article = { ...result, createdAt: new Date().toISOString(), model: model.model }
        await this.store.write(`days/${fresh.key}.json`, fresh)
        this.lastGenerationError = null
        return fresh.article
      })()
        .catch(error => {
          this.lastGenerationError = error.message
          throw error
        })
        .finally(() => {
          this.articleJob = null
        })
    }

    const article = await this.articleJob
    return { ok: true, article, cached: false }
  }

  // --------------------------------------------------------------- wrongbook

  async wrongbook() {
    const progress = await this.store.read('progress.json', () => ({}))
    const bank = await loadBank()
    return Object.entries(progress)
      .filter(([, state]) => state?.wrong > 0 && !state.known)
      .sort((a, b) => (b[1].wrong || 0) - (a[1].wrong || 0))
      .slice(0, 100)
      .map(([word, state]) => {
        const entry = bank.byWord.get(word)
        return entry ? { ...brief(entry), wrong: state.wrong, due: state.due } : null
      })
      .filter(Boolean)
  }

  // ------------------------------------------------------------------ export

  async exportDay(dir) {
    const settings = await this.settings()
    const target = expandHome(dir || settings.exportDir)
    if (!target) throw Object.assign(new Error('没有设置导出目录'), { statusCode: 400 })

    const state = await this.state()
    const day = await this.ensureDay()
    const lines = [
      `# 英语学习 · ${day.key}`,
      '',
      `- 连续打卡：${state.streaks.current} 天`,
      `- 今日进度：${state.today.doneCount}/${state.today.total}`,
      `- 词库范围：${settings.tag.toUpperCase()}，每日 ${settings.dailyCount} 词`,
      '',
      '## 今日词单',
      '',
      '| 单词 | 音标 | 释义 | 状态 |',
      '| --- | --- | --- | --- |',
    ]
    for (const entry of state.today.entries) {
      const status = entry.recognitionOnly ? '已会' : entry.spelled ? '已拼写' : entry.recognised ? '已认读' : '未完成'
      lines.push(`| ${entry.w} | /${entry.p || ''}/ | ${entry.t.replace(/\n/g, '<br>')} | ${status} |`)
    }
    if (day.article) {
      lines.push('', `## ${day.article.title}`, '', day.article.text, '', '> ' + day.article.translation.replace(/\n/g, '\n> '))
    }
    const wrong = await this.wrongbook()
    if (wrong.length) {
      lines.push('', '## 错词本', '')
      for (const word of wrong) lines.push(`- ${word.w} /${word.p || ''}/ — ${word.t.replace(/\n/g, ' ')}`)
    }

    await fs.mkdir(target, { recursive: true })
    const file = path.join(target, `${day.key}.md`)
    await fs.writeFile(file, lines.join('\n'), 'utf8')
    return { ok: true, path: file, dataDir }
  }
}
