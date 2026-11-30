import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { DAY_FILE_KEEP, MAX_ATTEMPT_IDS } from '../contract.js'
import { dataDir } from '../adapters/json-store.js'
import { brief, loadBank } from '../adapters/bank.js'
import { createDay, syncCompleted } from '../domain/day.js'
import { pickDueWords, pickNewWords } from '../domain/selection.js'
import { dayKeyOf, shiftDayKey } from '../domain/time.js'
import { RATING_VALUES, reviewWord, scheduleKnown } from '../domain/schedule.js'
import { resolveModel } from '../adapters/llm.js'
import { buildState } from './view.js'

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

function httpError(message, statusCode = 400) {
  return Object.assign(new Error(message), { statusCode })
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

export class LearningService {
  constructor({
    ctx,
    store,
    settings,
    clock = () => new Date(),
    bank = loadBank,
    generationErrors = new Map(),
  }) {
    this.ctx = ctx
    this.store = store
    this.settings = settings
    this.clock = clock
    this.bank = bank
    this.generationErrors = generationErrors
    this.mutex = new Mutex()
    this.dayJob = null
    this.gradeAttempts = new Map()
  }

  // ------------------------------------------------------------------- days

  async ensureDay() {
    const key = dayKeyOf(this.clock())
    const existing = await this.store.read(`days/${key}.json`, () => null)
    if (existing) return existing
    // Callers already serialise through `this.mutex`; taking it again here would
    // deadlock. A shared in-flight promise keeps concurrent first requests from
    // building two day files.
    if (!this.dayJob) {
      this.dayJob = this.createDay(key).finally(() => {
        this.dayJob = null
      })
    }
    return this.dayJob
  }

  async createDay(key) {
    const settings = await this.settings.read()
    const bank = await this.bank()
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

    const day = createDay({
      key,
      newWords: newEntries.map(entry => entry.w),
      reviews: reviewEntries.map(entry => entry.w),
      items,
      now,
    })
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

  async saveDay(day, progress) {
    syncCompleted(day)
    const entries = [{ rel: `days/${day.key}.json`, value: day }]
    if (progress) entries.push({ rel: 'progress.json', value: progress })
    await this.store.batch(entries)
    return day
  }

  // ------------------------------------------------------------------ state

  async state() {
    const settings = await this.settings.read()
    const day = await this.ensureDay()
    const bank = await this.bank()
    const progress = await this.store.read('progress.json', () => ({}))
    const sentences = await this.store.read('cache/sentences.json', () => ({}))
    const streaks = await this.streak()
    const model = this.modelInfo(settings)

    return buildState({
      settings,
      day,
      bank,
      progress,
      sentences,
      streaks,
      model,
      generationError: this.generationErrors.get(`article:${day.key}`) || null,
      now: this.clock().getTime(),
    })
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
    const today = dayKeyOf(this.clock())
    let cursor = today
    if (!completed.has(cursor)) cursor = shiftDayKey(cursor, -1)
    let streak = 0
    while (completed.has(cursor)) {
      streak += 1
      cursor = shiftDayKey(cursor, -1)
    }
    return { current: streak, todayDone: completed.has(today) }
  }

  // ---------------------------------------------------------------- actions

  async markRecognised(word) {
    return this.mutex.run(async () => {
      const day = structuredClone(await this.ensureDay())
      const item = word ? day.items[word] : null
      if (!item) throw httpError('这个词不在今天的词单里', 404)
      const wasRecognised = Boolean(item.recognised)
      item.recognised = true
      // A known word comes back as recognition-only review: completing that
      // review must move its due date, otherwise it occupies a review slot every
      // day forever. New words still get scheduled by the first grade.
      let nextProgress = null
      if (item.recognitionOnly && !wasRecognised) {
        const progress = await this.store.read('progress.json', () => ({}))
        nextProgress = {
          ...progress,
          [word]: scheduleKnown(progress[word] || {}, this.clock()),
        }
      }
      await this.saveDay(day, nextProgress)
      return this.state()
    })
  }

  async markKnown(word) {
    return this.mutex.run(async () => {
      const day = structuredClone(await this.ensureDay())
      if (!word || !day.items[word]) throw httpError('这个词不在今天的词单里', 404)
      const progress = await this.store.read('progress.json', () => ({}))
      const nextProgress = {
        ...progress,
        [word]: scheduleKnown(progress[word] || {}, this.clock()),
      }
      day.items[word].recognised = true
      day.items[word].spelled = true
      day.items[word].recognitionOnly = true
      await this.saveDay(day, nextProgress)
      return this.state()
    })
  }

  async grade(word, rating, attemptId) {
    if (!RATING_VALUES.includes(rating)) throw httpError('评级必须是 1-4')
    const attempt = typeof attemptId === 'string' && attemptId.trim() ? attemptId.trim().slice(0, 100) : null
    const attemptKey = attempt && word ? `${word}:${attempt}` : null

    return this.mutex.run(async () => {
      const day = structuredClone(await this.ensureDay())
      let item = word ? day.items[word] : null
      if (!item && word) {
        // Retraining a wrong-book word that is not part of today's list: accept it
        // so the word can still advance its schedule, without changing today's total.
        const bank = await this.bank()
        if (!bank.byWord.has(word)) throw httpError('词库里没有这个词', 404)
        item = day.items[word] = { recognised: true, spelled: false, wrong: 0, recognitionOnly: false }
      }
      if (!item) throw httpError('这个词不在今天的词单里', 404)

      // A retried click/request must not advance FSRS twice. The in-memory set
      // covers the usual double-click; the day file covers a restart.
      if (attemptKey && (this.gradeAttempts.has(attemptKey) || item.attempts?.includes(attempt))) {
        return this.state()
      }

      const settings = await this.settings.read()
      const now = this.clock()
      const progress = await this.store.read('progress.json', () => ({}))
      const card = reviewWord(progress[word], rating, settings.retention, now)
      const previous = progress[word] || {}
      const nextProgress = {
        ...progress,
        [word]: {
          ...card,
          known: false,
          wrong: (previous.wrong || 0) + (rating === 1 ? 1 : 0),
          lastRating: rating,
        },
      }

      if (attempt) {
        item.attempts = [...(item.attempts || []).slice(-(MAX_ATTEMPT_IDS - 1)), attempt]
      }
      if (rating === 1) {
        item.wrong = (item.wrong || 0) + 1
        item.spelled = false
      } else {
        item.spelled = true
        item.recognised = true
      }
      await this.saveDay(day, nextProgress)
      if (attemptKey) {
        // Only remember the attempt after the day and progress both reached
        // disk; a failed batch must remain retryable.
        this.gradeAttempts.set(attemptKey, Date.now())
        if (this.gradeAttempts.size > 500) {
          const oldest = this.gradeAttempts.keys().next().value
          this.gradeAttempts.delete(oldest)
        }
      }
      return this.state()
    })
  }

  // --------------------------------------------------------------- wrongbook

  async wrongbook() {
    const progress = await this.store.read('progress.json', () => ({}))
    const bank = await this.bank()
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
    const settings = await this.settings.read()
    const configured = expandHome(settings.exportDir)
    if (!configured) throw httpError('没有设置导出目录')
    const base = path.resolve(configured)
    const target = dir ? path.resolve(expandHome(String(dir))) : base
    if (!isInside(base, target)) throw httpError('导出目录不在设置的知识库目录内')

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
