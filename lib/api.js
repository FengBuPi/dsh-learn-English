import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs/promises'

import { JsonStore, DEFAULT_SETTINGS, TAGS, COUNTS, dataDir, dayKeyOf, shiftDayKey } from './store.js'
import { loadBank, brief, pickNewWords, pickDueWords } from './words.js'
import { RATING_VALUES, normalizeRetention, reviewWord, scheduleKnown } from './domain/schedule.js'
import { resolveModel } from './llm.js'
import { generateSentence, generateArticle } from './generate.js'
import { DAY_FILE_KEEP, MAX_ATTEMPT_IDS, MAX_BODY_BYTES } from './contract.js'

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

function isInside(parent, child) {
  const rel = path.relative(parent, child)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

export class EnglishApi {
  constructor(ctx, { store = new JsonStore(), clock = () => new Date() } = {}) {
    this.ctx = ctx
    this.store = store
    this.clock = clock
    this.mutex = new Mutex()
    this.dayJob = null
    this.sentenceJobs = new Map()
    this.articleJobs = new Map()
    this.gradeAttempts = new Map()
    this.generationErrors = new Map()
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
        this.assertWriteRequest(request, url)
        const body = await this.body(request)
        if (route === '/settings') return json(await this.updateSettings(body))
        if (route === '/recognised') return json(await this.markRecognised(body.word))
        if (route === '/known') return json(await this.markKnown(body.word))
        if (route === '/grade') return json(await this.grade(body.word, Number(body.rating), body.attemptId))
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
   * Mutations are local-only. A browser always sends Origin on a cross-origin
   * POST; requiring JSON also means a form/text/plain "simple request" cannot
   * reach the handler without a preflight.
   */
  assertWriteRequest(request, url) {
    const origin = request.headers.get('origin')
    if (origin) {
      let parsed
      try {
        parsed = new URL(origin)
      } catch {
        throw Object.assign(new Error('请求来源不合法'), { statusCode: 403 })
      }
      if (parsed.host !== url.host) {
        throw Object.assign(new Error('不允许跨站写入'), { statusCode: 403 })
      }
    }
    const contentType = (request.headers.get('content-type') || '').toLowerCase()
    if (!contentType.startsWith('application/json')) {
      throw Object.assign(new Error('请求必须是 application/json'), { statusCode: 415 })
    }
  }

  /**
   * WebRoute adaptor: the resource route only answers GET/HEAD, so mutations come
   * in through a plain node handler that we translate into a Fetch Request.
   */
  async handleNode(req, res) {
    try {
      const host = req.headers.host || '127.0.0.1'
      const url = new URL(req.url || '/', `http://${host}`)
      if (Number(req.headers['content-length'] || 0) > MAX_BODY_BYTES) {
        this.writeNodeError(res, 413, '请求体太大')
        req.resume()
        return
      }
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > MAX_BODY_BYTES) {
          this.writeNodeError(res, 413, '请求体太大')
          req.destroy()
          return
        }
        chunks.push(chunk)
      }
      const text = Buffer.concat(chunks).toString('utf8')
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

  writeNodeError(res, status, message) {
    const payload = JSON.stringify({ ok: false, error: message })
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(payload),
    })
    res.end(payload)
  }

  async body(request) {
    const declared = Number(request.headers.get('content-length') || 0)
    if (declared > MAX_BODY_BYTES) throw Object.assign(new Error('请求体太大'), { statusCode: 413 })
    const text = await request.text()
    if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) {
      throw Object.assign(new Error('请求体太大'), { statusCode: 413 })
    }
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
      next.retention = normalizeRetention(patch.retention)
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
    const now = this.clock()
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
      await this.store.remove(`days/${name}`)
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
      generationError: this.generationErrors.get(`article:${day.key}`) || null,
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
      const item = word ? day.items[word] : null
      if (!item) throw Object.assign(new Error('这个词不在今天的词单里'), { statusCode: 404 })
      const wasRecognised = Boolean(item.recognised)
      item.recognised = true
      // A known word comes back as recognition-only review: completing that
      // review must move its due date, otherwise it occupies a review slot every
      // day forever. New words still get scheduled by the first grade.
      if (item.recognitionOnly && !wasRecognised) {
        const progress = await this.store.read('progress.json', () => ({}))
        progress[word] = scheduleKnown(progress[word] || {}, this.clock())
        await this.store.write('progress.json', progress)
      }
      await this.saveDay(day)
      return this.state()
    })
  }

  async markKnown(word) {
    return this.mutex.run(async () => {
      const day = await this.ensureDay()
      if (!word || !day.items[word]) throw Object.assign(new Error('这个词不在今天的词单里'), { statusCode: 404 })
      const progress = await this.store.read('progress.json', () => ({}))
      progress[word] = scheduleKnown(progress[word] || {}, this.clock())
      await this.store.write('progress.json', progress)
      day.items[word].recognised = true
      day.items[word].spelled = true
      day.items[word].recognitionOnly = true
      await this.saveDay(day)
      return this.state()
    })
  }

  async grade(word, rating, attemptId) {
    if (!RATING_VALUES.includes(rating)) throw Object.assign(new Error('评级必须是 1-4'), { statusCode: 400 })
    const attempt = typeof attemptId === 'string' && attemptId.trim() ? attemptId.trim().slice(0, 100) : null
    const attemptKey = attempt && word ? `${word}:${attempt}` : null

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

      // A retried click/request must not advance FSRS twice. The in-memory set
      // covers the usual double-click; the day file covers a restart.
      if (attemptKey && (this.gradeAttempts.has(attemptKey) || item.attempts?.includes(attempt))) {
        return this.state()
      }

      const settings = await this.settings()
      const progress = await this.store.read('progress.json', () => ({}))
      const now = this.clock()
      const card = reviewWord(progress[word], rating, settings.retention, now)
      const previous = progress[word] || {}
      progress[word] = {
        ...card,
        known: false,
        wrong: (previous.wrong || 0) + (rating === 1 ? 1 : 0),
        lastRating: rating,
      }
      await this.store.write('progress.json', progress)

      if (attempt) {
        item.attempts = [...(item.attempts || []).slice(-(MAX_ATTEMPT_IDS - 1)), attempt]
        this.gradeAttempts.set(attemptKey, Date.now())
        if (this.gradeAttempts.size > 500) {
          const oldest = this.gradeAttempts.keys().next().value
          this.gradeAttempts.delete(oldest)
        }
      }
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
    if (!force && day.article) return { ok: true, article: day.article, cached: true }
    if (day.newWords.length === 0 && day.reviews.length === 0) throw new Error('今天的词单是空的')

    let job = this.articleJobs.get(key)
    if (!job) {
      job = (async () => {
        const settings = await this.settings()
        const bank = await loadBank()
        const model = resolveModel(this.ctx, settings)
        if (!model) throw new Error('还没有可用的模型，请先在 DSH 里配置模型')
        const words = day.newWords.length >= 3 ? day.newWords : [...day.newWords, ...day.reviews]
        const entries = words.map(word => bank.byWord.get(word)).filter(Boolean)
        const result = await generateArticle(this.ctx, model, entries)
        // Capture the day key at request time. If generation crosses 04:00, the
        // article must still belong to the day the learner started it on.
        const fresh = await this.store.read(`days/${key}.json`, () => null)
        if (!fresh) throw new Error('这一天的词单已经被清理了')
        fresh.article = { ...result, createdAt: this.clock().toISOString(), model: model.model }
        await this.store.write(`days/${key}.json`, fresh)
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
    const configured = expandHome(settings.exportDir)
    if (!configured) throw Object.assign(new Error('没有设置导出目录'), { statusCode: 400 })
    const base = path.resolve(configured)
    const target = dir ? path.resolve(expandHome(String(dir))) : base
    if (!isInside(base, target)) {
      throw Object.assign(new Error('导出目录不在设置的知识库目录内'), { statusCode: 400 })
    }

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
