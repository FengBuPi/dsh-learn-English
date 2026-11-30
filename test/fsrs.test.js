import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { fromCard, review } from '../lib/domain/fsrs.js'
import { normalizeRetention, scheduleKnown } from '../lib/domain/schedule.js'

const fixture = JSON.parse(await readFile(new URL('./fixtures/fsrs-5.2.0.json', import.meta.url), 'utf8'))

function liveCard(saved) {
  return {
    ...saved,
    due: new Date(saved.due),
    last_review: saved.last_review ? new Date(saved.last_review) : undefined,
  }
}

test('FSRS port matches ts-fsrs 5.2.0 golden cases', () => {
  for (const item of fixture.cases) {
    const actual = review(liveCard(item.card), item.rating, item.retention, new Date(item.now))
    assert.deepEqual(
      fromCard(actual),
      item.expected,
      `${item.name} retention=${item.retention} now=${item.now} rating=${item.rating}`,
    )
  }
})

test('toCard/fromCard round-trips the persisted shape', () => {
  const card = liveCard(fixture.cases.find(item => item.name === 'review').card)
  assert.deepEqual(fromCard(card), {
    due: card.due.toISOString(),
    s: card.stability,
    d: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last: card.last_review.toISOString(),
  })
})

test('review rejects a rating outside 1-4', () => {
  assert.throws(() => review(undefined, 0, 0.9), /expected 1-4/)
  assert.throws(() => review(undefined, 5, 0.9), /expected 1-4/)
})

test('known words are scheduled 30 days out and keep their history', () => {
  const now = new Date('2026-01-01T00:00:00Z')
  const next = scheduleKnown({ reps: 4, lapses: 1, wrong: 2 }, now)
  assert.equal(next.due, '2026-01-31T00:00:00.000Z')
  assert.equal(next.reps, 4)
  assert.equal(next.lapses, 1)
  assert.equal(next.wrong, 2)
  assert.equal(next.known, true)
  assert.equal(next.s, 30)
})

test('retention is clamped to the supported range', () => {
  assert.equal(normalizeRetention(0.5), 0.8)
  assert.equal(normalizeRetention(0.99), 0.95)
  assert.equal(normalizeRetention(undefined), 0.9)
})
