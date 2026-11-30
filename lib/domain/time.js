import { DAY_BOUNDARY_HOUR } from '../contract.js'

export { DAY_BOUNDARY_HOUR }

function pad(value) {
  return String(value).padStart(2, '0')
}

/**
 * The learning day rolls over at 04:00 local time, so a session after midnight
 * still belongs to the previous day. This is a pure calendar calculation: it
 * does not depend on the clock or on any stored state.
 */
export function dayKeyOf(date = new Date()) {
  const shifted = new Date(date.getTime() - DAY_BOUNDARY_HOUR * 3_600_000)
  return `${shifted.getFullYear()}-${pad(shifted.getMonth() + 1)}-${pad(shifted.getDate())}`
}

/** Shift a `YYYY-MM-DD` day key by whole calendar days, without DST surprises. */
export function shiftDayKey(key, delta) {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  date.setDate(date.getDate() + delta)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
