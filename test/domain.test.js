import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { dayKeyOf, shiftDayKey } from '../lib/domain/time.js'
import { createDay, dayItems, itemDone, syncCompleted } from '../lib/domain/day.js'
import { pickDueWords, pickNewWords } from '../lib/domain/selection.js'
import { JsonStore } from '../lib/adapters/json-store.js'
import { applySettingsPatch } from '../lib/app/settings.js'
import { buildState } from '../lib/app/view.js'
import { ARTICLE_PROMPT_VERSION, SENTENCE_PROMPT_VERSION } from '../lib/adapters/prompts.js'

test('the learning day rolls over at local 04:00', () => {
  assert.equal(dayKeyOf(new Date(2026, 0, 2, 3, 59)), '2026-01-01')
  assert.equal(dayKeyOf(new Date(2026, 0, 2, 4, 1)), '2026-01-02')
})

test('day keys shift across months, years, and leap days', () => {
  assert.equal(shiftDayKey('2024-02-28', 1), '2024-02-29')
  assert.equal(shiftDayKey('2024-02-29', 1), '2024-03-01')
  assert.equal(shiftDayKey('2024-12-31', 1), '2025-01-01')
  assert.equal(shiftDayKey('2025-01-01', -1), '2024-12-31')
})

test('day items deduplicate and recognise recognition-only completion', () => {
  const day = createDay({
    key: '2026-01-02',
    newWords: ['abandon', 'brief'],
    reviews: ['brief', 'candid'],
    items: {
      abandon: { recognised: true, spelled: true, recognitionOnly: false },
      brief: { recognised: true, spelled: true, recognitionOnly: false },
      candid: { recognised: true, spelled: false, recognitionOnly: true },
    },
  })
  assert.deepEqual(dayItems(day).map(entry => [entry.word, entry.kind]), [
    ['abandon', 'new'],
    ['brief', 'new'],
    ['candid', 'review'],
  ])
  assert.equal(itemDone(day.items.candid), true)
  assert.equal(syncCompleted(day).completed, true)

  day.items.abandon.recognised = true
  day.items.abandon.spelled = false
  assert.equal(syncCompleted(day).completed, false)
})

function fakeBank() {
  const words = {
    abandon: { w: 'abandon', f: 10 },
    brief: { w: 'brief', f: 20 },
    candid: { w: 'candid', f: 30 },
  }
  return {
    byWord: new Map(Object.entries(words)),
    byTag: { cet4: [words.abandon, words.brief, words.candid] },
  }
}

test('new words skip anything already in progress', () => {
  const picked = pickNewWords(fakeBank(), 'cet4', { abandon: {} }, 2)
  assert.deepEqual(picked.map(entry => entry.w), ['brief', 'candid'])
})

test('due words are oldest first and ignore unranked entries', () => {
  const now = new Date('2026-01-02T12:00:00Z')
  const progress = {
    abandon: { due: '2026-01-01T12:00:00Z' },
    brief: { due: '2025-12-30T12:00:00Z' },
    missing: { due: '2025-01-01T12:00:00Z' },
    future: { due: '2026-02-01T12:00:00Z' },
  }
  const picked = pickDueWords(fakeBank(), progress, now, 10)
  assert.deepEqual(picked.map(entry => entry.w), ['brief', 'abandon'])
})

test('JsonStore.update serialises concurrent read-modify-write cycles', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dle-store-'))
  try {
    const store = new JsonStore(dir)
    await Promise.all([
      store.update('counter.json', () => ({ n: 0 }), value => { value.n += 1; return value }),
      store.update('counter.json', () => ({ n: 0 }), value => { value.n += 1; return value }),
    ])
    assert.deepEqual(await store.read('counter.json'), { n: 2 })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('buildState hides cached sentences and articles from older prompts', () => {
  const day = createDay({
    key: '2026-01-02',
    newWords: ['abandon', 'brief'],
    reviews: [],
    items: {
      abandon: { recognised: false, spelled: false, wrong: 0, recognitionOnly: false },
      brief: { recognised: false, spelled: false, wrong: 0, recognitionOnly: false },
    },
  })
  day.article = {
    title: 'old',
    text: 'old story',
    translation: '旧故事',
    promptVersion: ARTICLE_PROMPT_VERSION - 1,
  }
  const state = buildState({
    settings: {},
    day,
    bank: fakeBank(),
    progress: {},
    sentences: {
      abandon: { s: 'current', t: '当前', promptVersion: SENTENCE_PROMPT_VERSION },
      brief: { s: 'stale', t: '过期' },
    },
    streaks: { current: 0, todayDone: false },
    model: { ready: false },
    now: Date.parse('2026-01-02T00:00:00Z'),
  })
  assert.equal(state.today.entries[0].sentence.s, 'current')
  assert.equal(state.today.entries[1].sentence, null)
  assert.equal(state.today.article, null)
})

test('settings validation rejects unknown choices and clamps retention', () => {
  const current = { dailyCount: 20, tag: 'cet4', accent: 'en-US', retention: 0.9, provider: null, model: null, exportDir: '' }
  assert.throws(() => applySettingsPatch(current, { dailyCount: 15 }), /每日词数/)
  assert.throws(() => applySettingsPatch(current, { tag: 'unknown' }), /词库范围/)
  assert.throws(() => applySettingsPatch(current, { accent: 'fr-FR' }), /英音/)
  assert.equal(applySettingsPatch(current, { retention: 1.5 }).retention, 0.95)
  assert.equal(applySettingsPatch(current, { retention: 0.1 }).retention, 0.8)
})
