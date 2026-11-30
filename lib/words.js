/**
 * Compatibility surface for word-bank loading and selection. New code should
 * import `adapters/bank.js` or `domain/selection.js` directly.
 */
export { loadBank, brief } from './adapters/bank.js'
export { rank, pickNewWords, pickDueWords } from './domain/selection.js'
