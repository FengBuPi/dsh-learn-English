import { API_PREFIX as API } from '../../lib/contract.js'

export async function api(path, body) {
  const init = body === undefined
    ? { method: 'GET' }
    : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
  let response
  try {
    response = await fetch(API + path, init)
  } catch {
    throw new Error('连不上本地服务，请确认 DSH 仍在运行')
  }
  let data
  try {
    data = await response.json()
  } catch {
    throw new Error(`服务返回了无法解析的内容（HTTP ${response.status}）`)
  }
  if (!response.ok || data.ok === false) throw new Error(data.error || `请求失败（HTTP ${response.status}）`)
  return data
}

export function makeAttemptId() {
  return globalThis.crypto?.randomUUID?.() || `a-${Date.now()}-${Math.random().toString(36).slice(2)}`
}
