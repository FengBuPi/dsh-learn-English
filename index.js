import { EnglishApi } from './lib/api.js'

export const name = 'learn-english'

// The Web GUI always provides webServer. Everything else (llm, agentDefaultModel)
// is looked up through ctx.get() at call time so a profile without a model
// still gets the word list and settings, just not generated sentences.
export const inject = ['webServer']

export function apply(ctx) {
  const api = new EnglishApi(ctx)
  ctx.inject(['webServer'], webCtx => {
    webCtx.effect(
      () =>
        // A resource route would only see GET/HEAD; the node handler covers POST too.
        webCtx.webServer.register({
          kind: 'prefix',
          path: '/english/api',
          handler: (req, res) => api.handleNode(req, res),
        }),
      'learn-english: api route',
    )
  })
}
