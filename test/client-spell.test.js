import test from 'node:test'
import assert from 'node:assert/strict'

import { blankWidth, buildQueue, moveQueueAfterKnown, ratingFor, splitBlank } from '../src/client/spell.js'

test('splitBlank finds a whole word case-insensitively', () => {
  const pieces = splitBlank('The Abandon ship was abandoned.', 'abandon')
  assert.deepEqual(pieces.map(piece => piece.blank ? '___' : piece.text), ['The ', '___', ' ship was abandoned.'])
})

test('splitBlank leaves a sentence without the word untouched', () => {
  assert.deepEqual(splitBlank('No target here.', 'abandon'), [{ text: 'No target here.' }])
})

test('blankWidth stays within the readable range', () => {
  assert.equal(blankWidth('a'), '4ch')
  assert.equal(blankWidth('abandon'), '8ch')
  assert.equal(blankWidth('a'.repeat(30)), '16ch')
})

test('buildQueue keeps only words that still need spelling', () => {
  const queue = buildQueue([
    { w: 'new', spelled: false, recognitionOnly: false },
    { w: 'done', spelled: true, recognitionOnly: false },
    { w: 'known', spelled: false, recognitionOnly: true },
  ])
  assert.deepEqual(queue, ['new'])
})

test('ratingFor rewards a clean first attempt', () => {
  assert.equal(ratingFor(0, 0), 3)
  assert.equal(ratingFor(1, 0), 2)
  assert.equal(ratingFor(0, 1), 2)
})

test('moveQueueAfterKnown removes the word and keeps the position stable', () => {
  assert.deepEqual(moveQueueAfterKnown(['a', 'b', 'c'], 2, 'a'), { queue: ['b', 'c'], index: 1 })
  assert.deepEqual(moveQueueAfterKnown(['a', 'b', 'c'], 1, 'c'), { queue: ['a', 'b'], index: 1 })
  assert.deepEqual(moveQueueAfterKnown(['a', 'b'], 0, 'z'), { queue: ['a', 'b'], index: 0 })
})
