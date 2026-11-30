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

/**
 * A small JSON-file store with a per-process cache. It deliberately has no
 * schema or domain knowledge: callers own the shape of each record.
 */
export class JsonStore {
  constructor(dir = dataDir) {
    this.dir = dir
    this.cache = new Map()
    this.tails = new Map()
  }

  file(rel) {
    return path.join(this.dir, rel)
  }

  async read(rel, fallback) {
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

  async write(rel, value) {
    const target = this.file(rel)
    await fs.mkdir(path.dirname(target), { recursive: true })
    const tmp = `${target}.tmp`
    await fs.writeFile(tmp, JSON.stringify(value, null, 2))
    await fs.rename(tmp, target)
    // Only publish to the cache after the bytes are durable; a failed write must
    // not leave this instance serving a value that never reached disk.
    this.cache.set(rel, value)
  }

  /**
   * Serialised read-modify-write for one file. Use this instead of read+write
   * whenever two requests could touch the same record.
   */
  async update(rel, fallback, mutate) {
    const previous = this.tails.get(rel) || Promise.resolve()
    const run = previous.then(async () => {
      const current = await this.read(rel, fallback)
      const next = await mutate(current)
      await this.write(rel, next)
      return next
    })
    this.tails.set(rel, run.then(() => undefined, () => undefined))
    return run
  }

  async remove(rel) {
    await fs.rm(this.file(rel), { force: true })
    this.cache.delete(rel)
  }

  async list(rel) {
    try {
      return await fs.readdir(this.file(rel))
    } catch (error) {
      if (error.code === 'ENOENT') return []
      throw error
    }
  }
}
