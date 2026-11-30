/**
 * Shared host/client contract: values both sides must agree on, with no
 * Node.js imports so the client bundle can import this file too.
 */

export const PANEL_ID = 'english'
export const API_PREFIX = '/english/api'

/** The local day rolls over at 04:00 so a late-night session still counts for "today". */
export const DAY_BOUNDARY_HOUR = 4

/** Words the scheduler knows about. A known word is still reviewed, recognition-only. */
export const KNOWN_INTERVAL_DAYS = 30

/** How many day files to keep before pruning. */
export const DAY_FILE_KEEP = 400

/** Request body cap for the local API. */
export const MAX_BODY_BYTES = 64 * 1024

/** How many recent attempt IDs a day item remembers for idempotency. */
export const MAX_ATTEMPT_IDS = 10

export const TAGS = ['cet4', 'cet6', 'ky', 'ielts', 'toefl', 'gre']

export const TAG_LABELS = {
  cet4: '四级',
  cet6: '六级',
  ky: '考研',
  ielts: '雅思',
  toefl: '托福',
  gre: 'GRE',
}

export const COUNTS = [10, 20, 30, 50]

/** UI rating numbers. The scheduler's `Rating` is mapped to these in domain/schedule. */
export const RATING = Object.freeze({
  again: 1,
  hard: 2,
  good: 3,
  easy: 4,
})
