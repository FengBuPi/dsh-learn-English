import { COUNTS, TAGS } from '../contract.js'
import { normalizeRetention } from '../domain/schedule.js'
import { DEFAULT_SETTINGS } from '../adapters/json-store.js'

function fail(message) {
  return Object.assign(new Error(message), { statusCode: 400 })
}

/** Validate a settings patch and return a complete settings record. */
export function applySettingsPatch(current, patch = {}) {
  const next = { ...current }
  if (patch.dailyCount !== undefined) {
    const count = Number(patch.dailyCount)
    if (!COUNTS.includes(count)) throw fail('每日词数只能是 10 / 20 / 30 / 50')
    next.dailyCount = count
  }
  if (patch.tag !== undefined) {
    if (!TAGS.includes(patch.tag)) throw fail('未知词库范围')
    next.tag = patch.tag
  }
  if (patch.accent !== undefined) {
    if (!['en-US', 'en-GB'].includes(patch.accent)) throw fail('只支持英音或美音')
    next.accent = patch.accent
  }
  if (patch.retention !== undefined) {
    next.retention = normalizeRetention(patch.retention)
  }
  if (patch.provider !== undefined) next.provider = patch.provider || null
  if (patch.model !== undefined) next.model = patch.model || null
  if (patch.exportDir !== undefined) next.exportDir = String(patch.exportDir || '')
  return next
}

export class SettingsService {
  constructor({ store }) {
    this.store = store
  }

  async read() {
    const stored = await this.store.read('settings.json', () => ({ ...DEFAULT_SETTINGS }))
    return { ...DEFAULT_SETTINGS, ...stored }
  }

  async update(patch = {}) {
    return this.store.update('settings.json', () => ({ ...DEFAULT_SETTINGS }), current =>
      applySettingsPatch({ ...DEFAULT_SETTINGS, ...current }, patch),
    )
  }
}
