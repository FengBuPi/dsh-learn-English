import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { EnglishApi } from '../lib/api.js'
import { JsonStore } from '../lib/store.js'
import { dayKeyOf } from '../lib/store.js'

const ctx = {
  get: () => undefined,
  logger: { warn: () => {} },
}

async function tempStore() {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dle-test-'))
  const store = new JsonStore(dir)
  return { dir, store, dispose: () => rm(dir, { recursive: true, force: true }) }
}

function dayFile(word, item) {
  const key = dayKeyOf()
  return {
    key,
    createdAt: new Date().toISOString(),
    newWords: [word],
    reviews: [],
    items: { [word]: item },
    article: null,
    completed: false,
  }
}

test('a recognition-only known review advances its due date', async () => {
  const { store, dispose } = await tempStore()
  try {
    const word = 'abandon'
    const yesterday = new Date(Date.now() - 86_400_000).toISOString()
    await store.write(`days/${dayKeyOf()}.json`, dayFile(word, {
      recognised: false,
      spelled: true,
      wrong: 0,
      recognitionOnly: true,
    }))
    await store.write('progress.json', {
      [word]: {
        due: yesterday,
        s: 5,
        d: 5,
        elapsed_days: 1,
        scheduled_days: 5,
        reps: 2,
        lapses: 0,
        state: 2,
        last: yesterday,
        known: true,
        wrong: 0,
      },
    })

    const api = new EnglishApi(ctx, { store })
    await api.markRecognised(word)

    const progress = await store.read('progress.json', () => ({}))
    assert.notEqual(progress[word].due, yesterday)
    assert.ok(Date.parse(progress[word].due) > Date.now() + 29 * 86_400_000)
    assert.equal(progress[word].known, true)

    const day = await store.read(`days/${dayKeyOf()}.json`, () => null)
    assert.equal(day.completed, true)
    assert.equal(day.items[word].recognised, true)
  } finally {
    await dispose()
  }
})

test('the same grade attempt only advances FSRS once', async () => {
  const { store, dispose } = await tempStore()
  try {
    const word = 'abandon'
    await store.write(`days/${dayKeyOf()}.json`, dayFile(word, {
      recognised: true,
      spelled: false,
      wrong: 0,
      recognitionOnly: false,
    }))
    await store.write('progress.json', {
      [word]: {
        due: new Date(Date.now() - 86_400_000).toISOString(),
        s: 5,
        d: 5,
        elapsed_days: 1,
        scheduled_days: 5,
        reps: 3,
        lapses: 0,
        state: 2,
        last: new Date(Date.now() - 86_400_000).toISOString(),
      },
    })

    const api = new EnglishApi(ctx, { store })
    const first = await api.grade(word, 3, 'attempt-1')
    const second = await api.grade(word, 3, 'attempt-1')

    const progress = await store.read('progress.json', () => ({}))
    assert.equal(first.today.entries[0].spelled, true)
    assert.equal(second.today.entries[0].spelled, true)
    assert.equal(progress[word].reps, 4)
    assert.equal(progress[word].lastRating, 3)
  } finally {
    await dispose()
  }
})


test('same-origin settings writes are persisted and reflected in state', async () => {
  const { store, dispose } = await tempStore()
  try {
    const api = new EnglishApi(ctx, { store })
    const response = await api.handle(new Request('http://127.0.0.1:60584/english/api/settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:60584' },
      body: JSON.stringify({ dailyCount: 30 }),
    }))
    assert.equal(response.status, 200)
    const payload = await response.json()
    assert.equal(payload.settings.dailyCount, 30)
    assert.equal(payload.state.settings.dailyCount, 30)
    assert.equal((await store.read('settings.json')).dailyCount, 30)
  } finally {
    await dispose()
  }
})

test('marking a word as known schedules it and completes the day', async () => {
  const { store, dispose } = await tempStore()
  try {
    const word = 'abandon'
    await store.write(`days/${dayKeyOf()}.json`, dayFile(word, {
      recognised: false,
      spelled: false,
      wrong: 0,
      recognitionOnly: false,
    }))
    const api = new EnglishApi(ctx, { store })
    const state = await api.markKnown(word)
    const progress = await store.read('progress.json', () => ({}))
    assert.equal(progress[word].known, true)
    assert.ok(Date.parse(progress[word].due) > Date.now() + 29 * 86_400_000)
    assert.equal(state.today.completed, true)
    assert.equal(state.today.entries[0].recognitionOnly, true)
  } finally {
    await dispose()
  }
})

test('mutations reject non-JSON and cross-origin requests', async () => {
  const { store, dispose } = await tempStore()
  try {
    const api = new EnglishApi(ctx, { store })
    const url = 'http://127.0.0.1:60584/english/api/grade'

    const text = await api.handle(new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify({ word: 'abandon', rating: 3 }),
    }))
    assert.equal(text.status, 415)

    const cross = await api.handle(new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://evil.test' },
      body: JSON.stringify({ word: 'abandon', rating: 3 }),
    }))
    assert.equal(cross.status, 403)
  } finally {
    await dispose()
  }
})

test('oversized request bodies are rejected', async () => {
  const { store, dispose } = await tempStore()
  try {
    const api = new EnglishApi(ctx, { store })
    const response = await api.handle(new Request('http://127.0.0.1:60584/english/api/settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ padding: 'x'.repeat(70_000) }),
    }))
    assert.equal(response.status, 413)
  } finally {
    await dispose()
  }
})

test('export cannot escape the configured knowledge-base directory', async () => {
  const { dir, store, dispose } = await tempStore()
  try {
    const base = path.join(dir, 'exports')
    await store.write('settings.json', { exportDir: base })
    const api = new EnglishApi(ctx, { store })
    await assert.rejects(
      () => api.exportDay(path.join(dir, 'elsewhere')),
      /不在设置的知识库目录内/,
    )
  } finally {
    await dispose()
  }
})
