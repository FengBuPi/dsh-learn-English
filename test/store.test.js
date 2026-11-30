import test from 'node:test'
import assert from 'node:assert/strict'
import { access, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { JsonStore } from '../lib/adapters/json-store.js'

async function tempDir() {
  return mkdtemp(path.join(os.tmpdir(), 'dle-store-'))
}

async function missing(file) {
  await assert.rejects(access(file), error => error.code === 'ENOENT')
}

test('JsonStore.batch writes every file and removes its journal', async () => {
  const dir = await tempDir()
  try {
    const store = new JsonStore(dir)
    await store.batch([
      { rel: 'progress.json', value: { abandon: { due: '2026-01-02' } } },
      { rel: 'days/2026-01-02.json', value: { key: '2026-01-02' } },
    ])

    assert.deepEqual(await store.read('progress.json'), { abandon: { due: '2026-01-02' } })
    assert.deepEqual(await store.read('days/2026-01-02.json'), { key: '2026-01-02' })
    await missing(path.join(dir, '.journal.json'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('JsonStore replays a batch journal after a simulated crash', async () => {
  const dir = await tempDir()
  try {
    const store = new JsonStore(dir)
    await store.write('progress.json', { abandon: { due: 'old' } })
    await store.write('days/2026-01-02.json', { key: '2026-01-02', completed: false })

    // Simulate a process dying after the journal hit disk but before the two
    // target files were both updated.
    await writeFile(path.join(dir, '.journal.json'), JSON.stringify({
      version: 1,
      startedAt: '2026-01-02T00:00:00.000Z',
      entries: [
        { rel: 'progress.json', value: { abandon: { due: 'new' } } },
        { rel: 'days/2026-01-02.json', value: { key: '2026-01-02', completed: true } },
      ],
    }))

    const recovered = new JsonStore(dir)
    assert.deepEqual(await recovered.read('progress.json'), { abandon: { due: 'new' } })
    assert.deepEqual(await recovered.read('days/2026-01-02.json'), {
      key: '2026-01-02',
      completed: true,
    })
    await missing(path.join(dir, '.journal.json'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('JsonStore replays its own failed batch on the next read', async () => {
  const dir = await tempDir()
  try {
    const store = new JsonStore(dir)
    const original = store._writeFile.bind(store)
    store._writeFile = async (rel, value) => {
      if (rel.startsWith('days/')) throw new Error('simulated disk failure')
      return original(rel, value)
    }

    await assert.rejects(store.batch([
      { rel: 'progress.json', value: { abandon: { due: 'new' } } },
      { rel: 'days/2026-01-02.json', value: { key: '2026-01-02', completed: true } },
    ]), /simulated disk failure/)

    // The next operation must replay the journal, not serve a half-applied
    // cache or leave the day missing.
    store._writeFile = original
    assert.deepEqual(await store.read('progress.json'), { abandon: { due: 'new' } })
    assert.deepEqual(await store.read('days/2026-01-02.json'), {
      key: '2026-01-02',
      completed: true,
    })
    await missing(path.join(dir, '.journal.json'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('JsonStore quarantines a corrupt journal instead of blocking reads', async () => {
  const dir = await tempDir()
  try {
    await writeFile(path.join(dir, '.journal.json'), '{not json')
    const store = new JsonStore(dir)
    assert.deepEqual(await store.read('missing.json', () => ({ ok: true })), { ok: true })
    const files = await readdir(dir)
    assert.ok(files.some(name => name.startsWith('.journal.json.corrupt-')))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('JsonStore.batch rejects escapes and duplicate paths', async () => {
  const dir = await tempDir()
  try {
    const store = new JsonStore(dir)
    await assert.rejects(store.batch([{ rel: '../escape.json', value: 1 }]), /\.\./)
    await assert.rejects(store.batch([
      { rel: 'same.json', value: 1 },
      { rel: 'same.json', value: 2 },
    ]), /重复路径/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
