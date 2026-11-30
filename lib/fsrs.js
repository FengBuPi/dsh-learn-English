import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const lib = require('../vendor/ts-fsrs.cjs')

export const { Rating, State, createEmptyCard } = lib

const schedulerCache = new Map()

function schedulerFor(retention) {
  let scheduler = schedulerCache.get(retention)
  if (!scheduler) {
    scheduler = lib.fsrs(
      lib.generatorParameters({
        request_retention: retention,
        // Day-granular scheduling: this app grades each word at most once per
        // day, so intra-day learning steps would only create same-day busywork.
        enable_short_term: false,
        learning_steps: [],
        relearning_steps: [],
      }),
    )
    schedulerCache.set(retention, scheduler)
  }
  return scheduler
}

/** Persisted shape: numbers instead of Date objects, so JSON stays compact. */
export function toCard(saved) {
  if (!saved) {
    return lib.createEmptyCard(new Date())
  }
  if (saved.stability !== undefined) {
    // Already a live Card (internal callers may pass one through).
    return saved
  }
  return {
    due: new Date(saved.due),
    stability: saved.s,
    difficulty: saved.d,
    elapsed_days: saved.elapsed_days || 0,
    scheduled_days: saved.scheduled_days || 0,
    reps: saved.reps || 0,
    lapses: saved.lapses || 0,
    state: saved.state ?? 0,
    last_review: saved.last ? new Date(saved.last) : undefined,
  }
}

export function fromCard(card) {
  return {
    due: card.due.toISOString(),
    s: card.stability,
    d: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last: card.last_review ? card.last_review.toISOString() : null,
  }
}

export function review(prev, rating, retention, now = new Date()) {
  const scheduler = schedulerFor(retention)
  const result = scheduler.next(toCard(prev), now, rating)
  return result.card
}

export function intervalDays(card) {
  return Math.max(1, Math.round(card.scheduled_days || 0))
}
