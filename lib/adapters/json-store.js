import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')

/** Everything this plugin persists lives here; override with DLE_DATA_DIR (tests, portable installs). */
export const dataDir = process.env.DLE_DATA_DIR || path.join(DSH_HOME, 'plugin-data', 'dsh-learn-english')

export const DEFAULT_SETTINGS = {
  dailyCount: 20,
  tag: 'cet4',
  accent: 'en-US',
  retention: 0.9,
  provider: null,
  model: null,
  exportDir: '~/英语学习知识库',
}

const JOURNAL_REL = '.journal.json'
const JOURNAL_VERSION = 1

function safeRel(rel) {
  if (typeof rel !== 'string' || !rel) throw new Error('存储路径必须是非空字符串')
  if (path.isAbsolute(rel)) throw new Error(`存储路径不能是绝对路径: ${rel}`)
  if (rel.split(/[\\/]+/).includes('..')) throw new Error(`存储路径不能包含 ..: ${rel}`)
  return rel
}

/**
 * A small JSON-file store with a per-process cache. It deliberately has no
 * schema or domain knowledge: callers own the shape of each record.
 *
 * Multi-file changes go through `batch`: the values are first written to a
 * journal, then applied one file at a time. If the process dies halfway, the
 * next store operation replays the journal. A single file is still written with
 * tmp+rename, so readers never observe a half-written JSON document.
 */
export class JsonStore {
  constructor(dir = dataDir) {
    this.dir = dir
    this.cache = new Map()
    this.operationTail = Promise.resolve()
    this.recoverPromise = null
    this.recovered = false
  }

  file(rel) {
    return path.join(this.dir, safeRel(rel))
  }

  _enqueue(fn) {
    const run = this.operationTail.then(fn, fn)
    this.operationTail = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  async _recoverOnce() {
    const journalPath = this.file(JOURNAL_REL)
    let raw
    try {
      raw = await fs.readFile(journalPath, 'utf8')
    } catch (error) {
      if (error.code === 'ENOENT') return
      throw error
    }

    let journal
    try {
      journal = JSON.parse(raw)
    } catch {
      // A truncated journal is not replayable. Keep it for inspection instead
      // of letting it block every future read.
      await fs.rename(journalPath, `${journalPath}.corrupt-${Date.now()}`)
      return
    }

    if (journal?.version !== JOURNAL_VERSION || !Array.isArray(journal.entries)) {
      await fs.rename(journalPath, `${journalPath}.corrupt-${Date.now()}`)
      return
    }

    for (const entry of journal.entries) {
      await this._writeFile(entry.rel, entry.value)
    }
    await fs.rm(journalPath, { force: true })
    for (const entry of journal.entries) this.cache.set(entry.rel, entry.value)
  }

  async recover() {
    if (this.recovered) return
    if (!this.recoverPromise) {
      this.recoverPromise = this._recoverOnce()
        .then(() => {
          this.recovered = true
        })
        .finally(() => {
          this.recoverPromise = null
        })
    }
    return this.recoverPromise
  }

  async _readValue(rel, fallback) {
    if (this.cache.has(rel)) return this.cache.get(rel)
    let value
    try {
      value = JSON.parse(await fs.readFile(this.file(rel), 'utf8'))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      value = typeof fallback === 'function' ? fallback() : structuredClone(fallback)
    }
    this.cache.set(rel, value)
    return value
  }

  async read(rel, fallback) {
    // Wait for an in-flight batch so a reader never observes a half-applied
    // journal. `_enqueue` callbacks use `_readValue` directly, so this cannot
    // deadlock with its own operation.
    await this.operationTail
    await this.recover()
    return this._readValue(rel, fallback)
  }

  async _writeFile(rel, value) {
    const target = this.file(rel)
    await fs.mkdir(path.dirname(target), { recursive: true })
    const tmp = `${target}.tmp`
    const handle = await fs.open(tmp, 'w')
    try {
      await handle.writeFile(JSON.stringify(value, null, 2), 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await fs.rename(tmp, target)
  }

  async write(rel, value) {
    return this._enqueue(async () => {
      await this.recover()
      await this._writeFile(rel, value)
      // Only publish to the cache after the bytes are durable; a failed write
      // must not leave this instance serving a value that never reached disk.
      this.cache.set(rel, value)
    })
  }

  /**
   * Serialised read-modify-write for one file. Use this instead of read+write
   * whenever two requests could touch the same record.
   */
  async update(rel, fallback, mutate) {
    return this._enqueue(async () => {
      await this.recover()
      const current = await this._readValue(rel, fallback)
      const next = await mutate(current)
      await this._writeFile(rel, next)
      this.cache.set(rel, next)
      return next
    })
  }

  /**
   * Write several files as one journaled unit. Recovery replays every entry, so
   * each target must be idempotent (our day/progress values are whole objects).
   */
  async batch(entries) {
    if (!Array.isArray(entries) || entries.length === 0) return []
    const seen = new Set()
    const normalized = entries.map(entry => {
      const rel = safeRel(entry?.rel)
      if (seen.has(rel)) throw new Error(`批量写入包含重复路径: ${rel}`)
      seen.add(rel)
      if (entry.value === undefined) throw new Error(`批量写入缺少值: ${rel}`)
      return { rel, value: entry.value }
    })

    return this._enqueue(async () => {
      await this.recover()
      const journal = {
        version: JOURNAL_VERSION,
        startedAt: new Date().toISOString(),
        entries: normalized,
      }
      await this._writeFile(JOURNAL_REL, journal)
      // From here until the journal is removed, a read must replay it rather
      // than trust the cache (the process may have died mid-batch).
      this.recovered = false
      for (const entry of normalized) {
        await this._writeFile(entry.rel, entry.value)
      }
      await fs.rm(this.file(JOURNAL_REL), { force: true })
      this.recovered = true
      for (const entry of normalized) this.cache.set(entry.rel, entry.value)
      return normalized
    })
  }

  async remove(rel) {
    return this._enqueue(async () => {
      await this.recover()
      await fs.rm(this.file(rel), { force: true })
      this.cache.delete(rel)
    })
  }

  async list(rel) {
    await this.operationTail
    await this.recover()
    try {
      return await fs.readdir(this.file(rel))
    } catch (error) {
      if (error.code === 'ENOENT') return []
      throw error
    }
  }
}
