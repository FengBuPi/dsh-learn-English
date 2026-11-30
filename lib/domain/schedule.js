import { fromCard, review } from './fsrs.js'
import { KNOWN_INTERVAL_DAYS, RATING } from '../contract.js'

export const RATING_VALUES = Object.freeze([
  RATING.again,
  RATING.hard,
  RATING.good,
  RATING.easy,
])

export function normalizeRetention(value, fallback = 0.9) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(0.95, Math.max(0.8, number))
}

/**
 * The only business-aware scheduling entry point. `prev` is the persisted
 * progress record (or a live card); the result is the persisted shape.
 */
export function reviewWord(prev, rating, retention, now = new Date()) {
  if (!RATING_VALUES.includes(rating)) {
    throw Object.assign(new Error('评级必须是 1-4'), { statusCode: 400 })
  }
  return fromCard(review(prev, rating, normalizeRetention(retention), now))
}

/** A known word is not scheduled by FSRS; it comes back for recognition in 30 days. */
export function scheduleKnown(prev = {}, now = new Date()) {
  const due = new Date(now.getTime() + KNOWN_INTERVAL_DAYS * 86_400_000)
  return {
    due: due.toISOString(),
    s: KNOWN_INTERVAL_DAYS,
    d: 5,
    elapsed_days: 0,
    scheduled_days: KNOWN_INTERVAL_DAYS,
    reps: prev.reps || 0,
    lapses: prev.lapses || 0,
    state: 2,
    last: now.toISOString(),
    known: true,
    wrong: prev.wrong || 0,
  }
}

export function isDue(progress, now = Date.now()) {
  const due = progress?.due ? Date.parse(progress.due) : NaN
  return Number.isFinite(due) && due <= now
}
