import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { JsonStore } from '../lib/adapters/json-store.js'
import { GenerationService } from '../lib/app/generation.js'
import { ARTICLE_PROMPT_VERSION, SENTENCE_PROMPT_VERSION } from '../lib/adapters/prompts.js'

function bank() {
  return {
    byWord: new Map([['abandon', { w: 'abandon', p: 'əˈbændən', t: '放弃' }]]),
  }
}

function settings() {
  return { read: async () => ({ provider: 'p', model: 'm' }) }
}

test('sentence cache is invalidated by prompt version and can be forced', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dle-gen-'))
  try {
    const store = new JsonStore(dir)
    let calls = 0
    const generateSentence = async () => ({
      s: `fresh ${++calls}`,
      t: '新句子',
      promptVersion: SENTENCE_PROMPT_VERSION,
    })
    const service = new GenerationService({
      ctx: {},
      store,
      settings: settings(),
      bank: async () => bank(),
      generateSentence,
      ensureDay: async () => null,
    })

    await store.write('cache/sentences.json', {
      abandon: { s: 'cached', t: '缓存', promptVersion: SENTENCE_PROMPT_VERSION },
    })
    assert.equal((await service.sentence('abandon')).cached, true)
    assert.equal(calls, 0)

    await store.write('cache/sentences.json', { abandon: { s: 'stale', t: '过期' } })
    const stale = await service.sentence('abandon')
    assert.equal(stale.cached, false)
    assert.equal(stale.sentence.s, 'fresh 1')
    assert.equal(calls, 1)

    const forced = await service.sentence('abandon', true)
    assert.equal(forced.sentence.s, 'fresh 2')
    assert.equal(calls, 2)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('article cache is regenerated when its prompt version changes', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dle-gen-'))
  try {
    const store = new JsonStore(dir)
    const day = {
      key: '2026-01-02',
      newWords: ['abandon'],
      reviews: [],
      items: {},
      article: { title: 'old', text: 'old', translation: '旧', promptVersion: ARTICLE_PROMPT_VERSION - 1 },
    }
    await store.write('days/2026-01-02.json', day)

    const service = new GenerationService({
      ctx: {},
      store,
      settings: settings(),
      bank: async () => bank(),
      ensureDay: async () => day,
      generateArticle: async () => ({
        title: 'new',
        text: 'new story',
        translation: '新故事',
        words: ['abandon'],
        missing: [],
        promptVersion: ARTICLE_PROMPT_VERSION,
      }),
    })

    const result = await service.article(false)
    assert.equal(result.cached, false)
    assert.equal(result.article.title, 'new')
    assert.equal(result.article.promptVersion, ARTICLE_PROMPT_VERSION)
    assert.equal((await store.read('days/2026-01-02.json')).article.title, 'new')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
