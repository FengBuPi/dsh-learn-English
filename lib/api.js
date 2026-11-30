import { JsonStore } from './adapters/json-store.js'
import { GenerationService } from './app/generation.js'
import { LearningService } from './app/learning.js'
import { SettingsService } from './app/settings.js'
import { Router } from './http/router.js'

/**
 * Composition root for the English learning API. This class is intentionally a
 * thin facade: transport lives in `http/router`, business rules in `app`, and
 * persistence in `adapters`.
 */
export class EnglishApi {
  constructor(ctx, { store = new JsonStore(), clock = () => new Date(), settingsService, learning, generation } = {}) {
    this.ctx = ctx
    this.store = store
    this.clock = clock
    this.settingsService = settingsService || new SettingsService({ store })
    const generationErrors = new Map()
    this.learning =
      learning ||
      new LearningService({
        ctx,
        store,
        settings: this.settingsService,
        clock,
        generationErrors,
      })
    this.generation =
      generation ||
      new GenerationService({
        ctx,
        store,
        settings: this.settingsService,
        ensureDay: () => this.learning.ensureDay(),
        clock,
        generationErrors,
      })
    this.router = new Router({ api: this, logger: ctx.logger })
  }

  handle(request) {
    return this.router.handle(request)
  }

  handleNode(req, res) {
    return this.router.handleNode(req, res)
  }

  settings() {
    return this.settingsService.read()
  }

  async updateSettings(patch) {
    const settings = await this.settingsService.update(patch)
    return { ok: true, settings, state: await this.state() }
  }

  ensureDay() {
    return this.learning.ensureDay()
  }

  state() {
    return this.learning.state()
  }

  markRecognised(word) {
    return this.learning.markRecognised(word)
  }

  markKnown(word) {
    return this.learning.markKnown(word)
  }

  grade(word, rating, attemptId) {
    return this.learning.grade(word, rating, attemptId)
  }

  sentence(word, force = false) {
    return this.generation.sentence(word, force)
  }

  article(force) {
    return this.generation.article(force)
  }

  wrongbook() {
    return this.learning.wrongbook()
  }

  exportDay(dir) {
    return this.learning.exportDay(dir)
  }
}
