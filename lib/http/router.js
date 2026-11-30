import { MAX_BODY_BYTES } from '../contract.js'

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function bad(message, status = 400) {
  return json({ ok: false, error: message }, status)
}

/**
 * Local HTTP facade. Everything below is transport: route matching, body
 * limits, origin/content-type checks, and turning a node request into a Fetch
 * Request. Business work stays in the app services.
 */
export class Router {
  constructor({ api, logger }) {
    this.api = api
    this.logger = logger
    this.routes = {
      'GET /state': () => this.api.state(),
      'GET /wrongbook': async () => ({ ok: true, words: await this.api.wrongbook() }),
      'POST /settings': body => this.api.updateSettings(body),
      'POST /recognised': body => this.api.markRecognised(body.word),
      'POST /known': body => this.api.markKnown(body.word),
      'POST /grade': body => this.api.grade(body.word, Number(body.rating), body.attemptId),
      'POST /sentence': body => this.api.sentence(body.word, body.force === true),
      'POST /article': body => this.api.article(Boolean(body.force)),
      'POST /export': body => this.api.exportDay(body.dir),
    }
  }

  routeOf(url) {
    return url.pathname.replace(/^\/english\/api/, '') || '/'
  }

  async handle(request) {
    const url = new URL(request.url)
    const route = this.routeOf(url)
    const key = `${request.method} ${route}`
    const action = this.routes[key]
    try {
      if (!action) return bad(`未知接口 ${request.method} ${route}`, 404)
      if (request.method === 'POST') {
        this.assertWriteRequest(request, url)
        const body = await this.body(request)
        return json(await action(body))
      }
      return json(await action())
    } catch (error) {
      const status = error.statusCode || 500
      if (status >= 500) this.logger?.warn?.(`[learn-english] ${key}: ${error.stack || error.message}`)
      return bad(error.message || '出错了', status)
    }
  }

  /**
   * Mutations are local-only. A browser always sends Origin on a cross-origin
   * POST; requiring JSON also means a form/text/plain "simple request" cannot
   * reach the handler without a preflight.
   */
  assertWriteRequest(request, url) {
    const origin = request.headers.get('origin')
    if (origin) {
      let parsed
      try {
        parsed = new URL(origin)
      } catch {
        throw Object.assign(new Error('请求来源不合法'), { statusCode: 403 })
      }
      if (parsed.host !== url.host) throw Object.assign(new Error('不允许跨站写入'), { statusCode: 403 })
    }
    const contentType = (request.headers.get('content-type') || '').toLowerCase()
    if (!contentType.startsWith('application/json')) {
      throw Object.assign(new Error('请求必须是 application/json'), { statusCode: 415 })
    }
  }

  async body(request) {
    const declared = Number(request.headers.get('content-length') || 0)
    if (declared > MAX_BODY_BYTES) throw Object.assign(new Error('请求体太大'), { statusCode: 413 })
    const text = await request.text()
    if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) {
      throw Object.assign(new Error('请求体太大'), { statusCode: 413 })
    }
    if (!text) return {}
    try {
      return JSON.parse(text)
    } catch {
      throw Object.assign(new Error('请求体不是合法 JSON'), { statusCode: 400 })
    }
  }

  /**
   * WebRoute adaptor: the resource route only answers GET/HEAD, so mutations
   * come in through a plain node handler that we translate into a Fetch Request.
   */
  async handleNode(req, res) {
    try {
      const host = req.headers.host || '127.0.0.1'
      const url = new URL(req.url || '/', `http://${host}`)
      if (Number(req.headers['content-length'] || 0) > MAX_BODY_BYTES) {
        this.writeNodeError(res, 413, '请求体太大')
        req.resume()
        return
      }
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > MAX_BODY_BYTES) {
          this.writeNodeError(res, 413, '请求体太大')
          req.destroy()
          return
        }
        chunks.push(chunk)
      }
      const text = Buffer.concat(chunks).toString('utf8')
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : text,
      })
      const response = await this.handle(request)
      res.writeHead(response.status, Object.fromEntries(response.headers))
      res.end(Buffer.from(await response.arrayBuffer()))
    } catch (error) {
      this.logger?.warn?.(`[learn-english] ${req.method} ${req.url}: ${error.stack || error.message}`)
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ ok: false, error: error.message || '出错了' }))
    }
  }

  writeNodeError(res, status, message) {
    const payload = JSON.stringify({ ok: false, error: message })
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(payload),
    })
    res.end(payload)
  }
}
