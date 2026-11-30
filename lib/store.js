/**
 * Compatibility surface for the storage helpers. New code should import the
 * adapter or domain module directly.
 */
export { JsonStore, dataDir, DEFAULT_SETTINGS } from './adapters/json-store.js'
export { dayKeyOf, shiftDayKey, DAY_BOUNDARY_HOUR } from './domain/time.js'
export { TAGS, COUNTS } from './contract.js'
