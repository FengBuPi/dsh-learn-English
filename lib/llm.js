/** Model plumbing shared by every generated artifact (sentences, articles). */

const TIMEOUT_MS = 90_000

/**
 * The settings sheet may pin a provider/model; otherwise follow the user's
 * default selection in DSH so the plugin behaves like the rest of the app.
 */
export function resolveModel(ctx, settings) {
  if (settings?.provider && settings?.model) {
    return { provider: settings.provider, model: settings.model }
  }
  try {
    const selection = ctx.get('agentDefaultModel')?.currentSelection?.()
    if (selection?.provider && selection?.model) {
      return {
        provider: selection.provider,
        model: selection.model,
        reasoningEffort: selection.reasoningEffort,
      }
    }
  } catch {
    // Fall through to the explicit error below.
  }
  return null
}

export async function complete(ctx, model, { system, prompt, maxTokens = 1600, temperature = 0.7 }) {
  const llm = ctx.get('llm')
  if (!llm?.stream) throw new Error('当前 DSH 没有可用的模型服务，无法生成内容')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const stream = llm.stream({
      provider: model.provider,
      model: model.model,
      ...(model.reasoningEffort ? { reasoningEffort: model.reasoningEffort } : {}),
      ...(system ? { system } : {}),
      messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
      temperature,
      maxTokens,
      signal: controller.signal,
    })

    let text = ''
    for await (const chunk of stream) {
      if (chunk.type === 'text-delta') {
        text += chunk.text
      } else if (chunk.type === 'finish') {
        const kind = chunk.reason?.kind
        if (kind && kind !== 'stop') {
          const detail = chunk.reason?.failure?.message ? `：${chunk.reason.failure.message}` : ''
          throw new Error(`模型生成中断（${kind}）${detail}`)
        }
      }
    }
    if (!text.trim()) throw new Error('模型没有返回内容')
    return text.trim()
  } finally {
    clearTimeout(timer)
  }
}

/** Models like to wrap JSON in prose or fences; take the outermost object. */
export function parseJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const body = fenced ? fenced[1] : text
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('模型返回的内容不是 JSON')
  return JSON.parse(body.slice(start, end + 1))
}

export function mentions(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text)
}
