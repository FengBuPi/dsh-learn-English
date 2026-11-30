import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

/** The local day rolls over at 04:00 so a late-night session still counts for "today". */
export const DAY_BOUNDARY_HOUR = 4

const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')

/** Everything this plugin persists lives here; override with DLE_DATA_DIR (tests, portable installs). */
export const dataDir = process.env.DLE_DATA_DIR || path.join(DSH_HOME, 'plugin-data', 'dsh-learn-english')

function pad(n) {
  return String(n).padStart(2, '0')
}

export function dayKeyOf(date = new Date()) {
  const shifted = new Date(date.getTime() - DAY_BOUNDARY_HOUR * 3600 * 1000)
  return `${shifted.getFullYear()}-${pad(shifted.getMonth() + 1)}-${pad(shifted.getDate())}`
}

export function shiftDayKey(key, delta) {
  const [y, m, d] = key.split('-').map(Number)
  const day = new Date(y, m - 1, d, 12)
  day.setDate(day.getDate() + delta)
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`
}

export class JsonStore {
  constructor(dir = dataDir) {
    this.dir = dir
    this.cache = new Map()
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
    this.cache.set(rel, value)
    const target = this.file(rel)
    await fs.mkdir(path.dirname(target), { recursive: true })
    const tmp = `${target}.tmp`
    await fs.writeFile(tmp, JSON.stringify(value, null, 2))
    await fs.rename(tmp, target)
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

export const DEFAULT_SETTINGS = {
  dailyCount: 20,
  tag: 'cet4',
  accent: 'en-US',
  retention: 0.9,
  provider: null,
  model: null,
  exportDir: '~/英语学习知识库',
}

export const TAGS = ['cet4', 'cet6', 'ky', 'ielts', 'toefl', 'gre']
export const COUNTS = [10, 20, 30, 50]
