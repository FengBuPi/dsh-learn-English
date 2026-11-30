/**
 * FSRS-6 scheduler — readable source.
 *
 * Ported formula-for-formula from ts-fsrs 5.2.0 (`src/fsrs/{algorithm,default,
 * impl/long_term_scheduler}.ts`), MIT, https://github.com/open-spaced-repetition/ts-fsrs.
 * Only the path this app uses is kept: one grade per word per day, so the
 * short-term scheduler and the intra-day learning steps are not ported. Every
 * grade here uses the long-term scheduler (`enable_short_term: false`,
 * `learning_steps: []`), which is what the old FSRS adapter configured.
 *
 * Vocabulary (D = difficulty, S = stability, R = retrievability) is defined in
 * GLOSSARY.md. The published model is described at
 * https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm.
 */

/** Grade sent to the scheduler. `Manual` exists only to mirror ts-fsrs. */
export const Rating = Object.freeze({
  Manual: 0,
  Again: 1,
  Hard: 2,
  Good: 3,
  Easy: 4,
})

/** Card lifecycle. This scheduler always returns a card in `Review`. */
export const State = Object.freeze({
  New: 0,
  Learning: 1,
  Review: 2,
  Relearning: 3,
})

const DAY_MS = 24 * 60 * 60 * 1000
const S_MIN = 0.001
const S_MAX = 36_500
const MAX_INTERVAL = 36_500

/**
 * FSRS-6 default weights (`default_w` in ts-fsrs). `W[20]` is the decay of the
 * forgetting curve; the other 20 are the model parameters.
 */
const W = Object.freeze([
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722,
  0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425,
  0.0912, 0.0658, 0.1542,
])

/** `decay = -w20`, `factor = e^(ln(0.9) / decay) - 1`, rounded like upstream. */
const DECAY = -W[20]
const FACTOR = round8(Math.exp(Math.pow(DECAY, -1) * Math.log(0.9)) - 1)

const modifierCache = new Map()

function round8(value) {
  return +value.toFixed(8)
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * `I(r, S) = (r^(1/decay) - 1) / factor * S` with `r` the target retention.
 * At the default 0.9 the modifier is 1, so the next interval equals S.
 */
function intervalModifier(retention) {
  let modifier = modifierCache.get(retention)
  if (modifier === undefined) {
    modifier = round8((Math.pow(retention, 1 / DECAY) - 1) / FACTOR)
    modifierCache.set(retention, modifier)
  }
  return modifier
}

/** `R(t, S) = (1 + factor * t / S)^decay`, the probability of recall after t days. */
function forgettingCurve(elapsedDays, stability) {
  return round8(Math.pow(1 + (FACTOR * elapsedDays) / stability, DECAY))
}

/** `S0(G) = max(w[G-1], 0.1)`. */
function initStability(rating) {
  return Math.max(W[rating - 1], 0.1)
}

/** `D0(G) = w4 - e^((G-1) * w5) + 1`, clamped to [1, 10] by the caller. */
function initDifficulty(rating) {
  return round8(W[4] - Math.exp((rating - 1) * W[5]) + 1)
}

/**
 * `D' = D + linear_damping(-w6 * (G-3), D)`, then mean-reverted towards
 * `D0(Easy)` with weight `w7`, clamped to [1, 10].
 */
function nextDifficulty(difficulty, rating) {
  const delta = -W[6] * (rating - 3)
  const damped = round8((delta * (10 - difficulty)) / 9)
  const next = difficulty + damped
  return clamp(round8(W[7] * initDifficulty(Rating.Easy) + (1 - W[7]) * next), 1, 10)
}

/**
 * `S'r = S * (1 + e^w8 * (11-D) * S^-w9 * (e^((1-R)*w10) - 1)
 *        * w15[if Hard] * w16[if Easy])`, clamped to [S_MIN, S_MAX].
 */
function nextRecallStability(difficulty, stability, retrievability, rating) {
  const hardPenalty = rating === Rating.Hard ? W[15] : 1
  const easyBonus = rating === Rating.Easy ? W[16] : 1
  const next =
    stability *
    (1 +
      Math.exp(W[8]) *
        (11 - difficulty) *
        Math.pow(stability, -W[9]) *
        (Math.exp((1 - retrievability) * W[10]) - 1) *
        hardPenalty *
        easyBonus)
  return round8(clamp(next, S_MIN, S_MAX))
}

/** `S'f = w11 * D^-w12 * ((S+1)^w13 - 1) * e^((1-R)*w14)`, clamped to [S_MIN, S_MAX]. */
function nextForgetStability(difficulty, stability, retrievability) {
  const next =
    W[11] *
    Math.pow(difficulty, -W[12]) *
    (Math.pow(stability + 1, W[13]) - 1) *
    Math.exp((1 - retrievability) * W[14])
  return round8(clamp(next, S_MIN, S_MAX))
}

/** `I = min(max(1, round(S * modifier)), maximum_interval)`; fuzzing is off. */
function nextInterval(stability, modifier) {
  return Math.min(Math.max(1, Math.round(stability * modifier)), MAX_INTERVAL)
}

/** Whole days between two instants, by UTC calendar date (upstream dateDiffInDays). */
function elapsedDaysSince(lastReview, now) {
  const from = Date.UTC(
    lastReview.getUTCFullYear(),
    lastReview.getUTCMonth(),
    lastReview.getUTCDate(),
  )
  const to = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.floor((to - from) / DAY_MS)
}

function addDays(from, days) {
  return new Date(from.getTime() + days * DAY_MS)
}

/**
 * The scheduler. Both new and review cards go through the same four-branch
 * calculation because the intervals are ordered afterwards: Again <= Hard <
 * Good < Easy, which cannot be derived per-branch.
 */
function schedule(card, rating, modifier, now) {
  const isNew = card.state === State.New
  const elapsed = isNew
    ? 0
    : card.last_review
      ? elapsedDaysSince(card.last_review, now)
      : 0
  const retrievability = isNew ? 0 : forgettingCurve(elapsed, card.stability)

  const branches = {}
  for (const grade of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]) {
    if (isNew) {
      branches[grade] = {
        difficulty: clamp(initDifficulty(grade), 1, 10),
        stability: initStability(grade),
      }
    } else if (grade === Rating.Again) {
      branches[grade] = {
        difficulty: nextDifficulty(card.difficulty, grade),
        // A lapse never increases stability: clamp the old S by the forget bound.
        stability: clamp(
          card.stability,
          S_MIN,
          nextForgetStability(card.difficulty, card.stability, retrievability),
        ),
      }
    } else {
      branches[grade] = {
        difficulty: nextDifficulty(card.difficulty, grade),
        stability: nextRecallStability(
          card.difficulty,
          card.stability,
          retrievability,
          grade,
        ),
      }
    }
  }

  let again = nextInterval(branches[Rating.Again].stability, modifier)
  let hard = nextInterval(branches[Rating.Hard].stability, modifier)
  let good = nextInterval(branches[Rating.Good].stability, modifier)
  let easy = nextInterval(branches[Rating.Easy].stability, modifier)

  again = Math.min(again, hard)
  hard = Math.max(hard, again + 1)
  good = Math.max(good, hard + 1)
  easy = Math.max(easy, good + 1)

  const intervals = {
    [Rating.Again]: again,
    [Rating.Hard]: hard,
    [Rating.Good]: good,
    [Rating.Easy]: easy,
  }
  const chosen = branches[rating]

  return {
    ...card,
    due: addDays(now, intervals[rating]),
    stability: chosen.stability,
    difficulty: chosen.difficulty,
    elapsed_days: elapsed,
    scheduled_days: intervals[rating],
    learning_steps: 0,
    reps: card.reps + 1,
    lapses: card.lapses + (rating === Rating.Again && !isNew ? 1 : 0),
    state: State.Review,
    last_review: now,
  }
}

/** Persisted shape: numbers instead of Date objects, so JSON stays compact. */
export function toCard(saved) {
  if (!saved) {
    return createEmptyCard(new Date())
  }
  if (saved.stability !== undefined) {
    // Already a live card (internal callers may pass one through).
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

export function createEmptyCard(now = new Date()) {
  return {
    due: now,
    stability: 0,
    difficulty: 0,
    elapsed_days: 0,
    scheduled_days: 0,
    learning_steps: 0,
    reps: 0,
    lapses: 0,
    state: State.New,
    last_review: undefined,
  }
}

export function review(prev, rating, retention, now = new Date()) {
  if (rating < Rating.Again || rating > Rating.Easy) {
    throw new Error(`Cannot review rating ${rating}: expected 1-4`)
  }
  return schedule(toCard(prev), rating, intervalModifier(retention), now)
}

export function intervalDays(card) {
  return Math.max(1, Math.round(card.scheduled_days || 0))
}
