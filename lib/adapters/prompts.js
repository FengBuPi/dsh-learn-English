/**
 * Bump a version whenever its prompt (or the shape it asks the model to
 * return) changes. Cached sentences/articles carrying an older version are
 * ignored and regenerated on demand instead of being served forever.
 */
export const SENTENCE_PROMPT_VERSION = 1
export const ARTICLE_PROMPT_VERSION = 1
