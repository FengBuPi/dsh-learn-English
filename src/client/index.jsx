import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const PANEL_ID = 'english'
const API = '/english/api'
const TAGS = [
  ['cet4', '四级'],
  ['cet6', '六级'],
  ['ky', '考研'],
  ['ielts', '雅思'],
  ['toefl', '托福'],
  ['gre', 'GRE'],
]
const COUNTS = [10, 20, 30, 50]

const CSS = `
.dle-root {
  height: 100%;
  overflow: auto;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: -apple-system, "SF Pro Text", "PingFang SC", "Helvetica Neue", system-ui, sans-serif;
}
.dle-inner {
  width: 100%; max-width: 960px; margin: 0 auto; padding: 34px 32px 56px;
  box-sizing: border-box; flex: 1 0 auto; display: flex; flex-direction: column;
}
.dle-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.dle-brand { display: flex; align-items: center; gap: 12px; }
.dle-logo {
  width: 38px; height: 38px; border-radius: 11px;
  display: grid; place-items: center;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-brand-primary);
  font-size: 19px; font-weight: 650; letter-spacing: .02em;
}
.dle-title { margin: 0; font-size: 17px; font-weight: 650; letter-spacing: .01em; }
.dle-sub { margin: 3px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-head-right { display: flex; align-items: center; gap: 8px; }
.dle-pill {
  display: inline-flex; align-items: center; gap: 6px;
  height: 28px; padding: 0 10px; border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px; color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
.dle-pill b { color: var(--dsw-alias-label-primary); font-weight: 600; }
.dle-icon-btn {
  width: 28px; height: 28px; display: grid; place-items: center;
  border-radius: 8px; border: 1px solid transparent; background: transparent;
  color: var(--dsw-alias-label-secondary); cursor: pointer;
}
.dle-icon-btn:hover { background: var(--dsw-alias-bg-layer-1); border-color: var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); }
.dle-meter { margin-top: 22px; height: 5px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.dle-meter > i { display: block; height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); transition: width .35s ease; }
.dle-meter-row { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-tabs { display: flex; gap: 4px; margin-top: 22px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.dle-tab {
  position: relative; border: 0; background: transparent; cursor: pointer;
  padding: 9px 14px 11px; font-size: 13px; font-weight: 550; color: var(--dsw-alias-label-secondary);
  display: inline-flex; align-items: center; gap: 7px;
}
.dle-tab:hover { color: var(--dsw-alias-label-primary); }
.dle-tab[data-on="1"] { color: var(--dsw-alias-label-primary); }
.dle-tab[data-on="1"]::after {
  content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px;
  border-radius: 2px; background: var(--dsw-alias-brand-primary);
}
.dle-tab small { font-size: 11px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.dle-body { flex: 1 0 auto; display: flex; flex-direction: column; padding-top: 24px; padding-bottom: 100px; }
.dle-body > * { width: 100%; margin-block: auto; }
.dle-card {
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 20px;
  padding: 34px;
}
.dle-word-card {
  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  min-height: 400px; padding: 64px 44px 56px;
}
.dle-word { font-size: 64px; font-weight: 600; letter-spacing: .01em; line-height: 1.1; max-width: 100%; overflow-wrap: break-word; }
.dle-phonetic {
  margin-top: 16px; display: inline-flex; align-items: center; gap: 8px;
  font-size: 15px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums;
}
.dle-speaking { color: var(--dsw-alias-brand-primary); background: transparent; border: 0; padding: 2px; cursor: pointer; display: inline-grid; place-items: center; border-radius: 6px; }
.dle-speaking:hover { background: var(--dsw-alias-bg-layer-2); }
.dle-meaning {
  margin-top: 26px; max-width: 600px; font-size: 16px; line-height: 1.8;
  color: var(--dsw-alias-label-primary); white-space: pre-line;
}
.dle-meaning.masked { color: var(--dsw-alias-label-secondary); }
.dle-actions { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 34px; }
.dle-btn {
  height: 36px; padding: 0 18px; border-radius: 10px; font-size: 14px; font-weight: 550;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); cursor: pointer;
  transition: background .15s ease, border-color .15s ease, opacity .15s ease;
}
.dle-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.dle-btn.primary { background: var(--dsw-alias-brand-primary); border-color: transparent; color: var(--dsw-alias-label-primary-inverted, var(--dsw-alias-bg-base)); }
.dle-btn.primary:hover { opacity: .92; }
.dle-btn.primary .dle-kbd { color: inherit; border-color: color-mix(in srgb, currentColor 40%, transparent); }
.dle-btn.quiet { background: transparent; border-color: transparent; color: var(--dsw-alias-label-secondary); }
.dle-btn.quiet:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.dle-btn:disabled { opacity: .45; cursor: not-allowed; }
.dle-empty { text-align: center; padding: 56px 20px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.9; }
.dle-sentence { font-size: 26px; line-height: 2; letter-spacing: .002em; }
.dle-blank {
  display: inline-block; vertical-align: baseline; min-width: 3ch;
  margin: 0 2px; padding: 0 6px 2px;
  background: transparent; border: 0; border-bottom: 2px solid var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary); font: inherit; line-height: 1.25; text-align: center; outline: none;
}
.dle-blank:focus { background: var(--dsw-alias-bg-layer-2); border-radius: 5px 5px 0 0; }
.dle-blank[data-state="ok"] { color: var(--dsw-alias-state-success-primary); border-bottom-color: var(--dsw-alias-state-success-primary); }
.dle-blank[data-state="bad"] { color: var(--dsw-alias-state-error-primary); border-bottom-color: var(--dsw-alias-state-error-primary); }
.dle-trans { margin-top: 18px; font-size: 13px; line-height: 1.85; color: var(--dsw-alias-label-secondary); }
.dle-feedback { margin-top: 18px; font-size: 13px; min-height: 20px; }
.dle-feedback.ok { color: var(--dsw-alias-state-success-primary); }
.dle-feedback.bad { color: var(--dsw-alias-state-error-primary); }
.dle-taskbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-article-title { font-size: 26px; font-weight: 600; margin: 0 0 20px; }
.dle-article-text { font-size: 17px; line-height: 1.95; white-space: pre-wrap; }
.dle-article-text p { margin: 0 0 14px; }
.dle-wordmark {
  border: 0; background: transparent; padding: 0; margin: 0; font: inherit;
  color: var(--dsw-alias-label-primary); font-weight: 650; cursor: pointer;
  border-bottom: 1px dashed var(--dsw-alias-border-l2);
}
.dle-wordmark:hover { color: var(--dsw-alias-brand-primary); border-bottom-color: currentColor; }
.dle-article-foot { margin-top: 22px; display: flex; gap: 10px; flex-wrap: wrap; }
.dle-translation { margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 13px; line-height: 1.9; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; }
.dle-loading { display: inline-flex; align-items: center; gap: 9px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
.dle-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary); animation: dle-pulse 1.1s ease-in-out infinite; }
.dle-dot:nth-child(2) { animation-delay: .16s; }
.dle-dot:nth-child(3) { animation-delay: .32s; }
@keyframes dle-pulse { 0%, 100% { opacity: .25; transform: scale(.85); } 50% { opacity: 1; transform: scale(1); } }
.dle-mask {
  position: fixed; inset: 0; z-index: 40; display: grid; place-items: center;
  background: var(--dsw-alias-bg-overlay);
  background: color-mix(in srgb, var(--dsw-alias-bg-overlay) 72%, transparent);
  padding: 20px;
}
.dle-sheet {
  width: min(560px, 100%); max-height: min(76vh, 720px); overflow: auto;
  background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 16px; box-shadow: 0 18px 48px rgba(0,0,0,.18); padding: 22px 22px 18px;
}
.dle-sheet h3 { margin: 0 0 4px; font-size: 15px; font-weight: 650; }
.dle-sheet p.hint { margin: 0 0 18px; font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.7; }
.dle-field { margin-bottom: 18px; }
.dle-field > label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 8px; color: var(--dsw-alias-label-secondary); }
.dle-chips { display: flex; flex-wrap: wrap; gap: 7px; }
.dle-chip {
  height: 28px; padding: 0 12px; border-radius: 8px; font-size: 12px;
  border: 1px solid var(--dsw-alias-border-l1); background: transparent;
  color: var(--dsw-alias-label-primary); cursor: pointer;
}
.dle-chip:hover { background: var(--dsw-alias-bg-layer-1); }
.dle-chip[data-on="1"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); }
.dle-input {
  width: 100%; height: 32px; padding: 0 10px; border-radius: 8px; font-size: 12px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); outline: none;
}
.dle-input:focus { border-color: var(--dsw-alias-brand-primary); }
.dle-sheet-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 8px; }
.dle-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid var(--dsw-alias-border-l1); }
.dle-row:first-of-type { border-top: 0; }
.dle-row b { font-weight: 600; font-size: 14px; }
.dle-row span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-toast {
  position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%);
  z-index: 60; max-width: min(560px, 90vw);
  background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px; padding: 10px 14px; font-size: 12.5px; color: var(--dsw-alias-label-primary);
  box-shadow: 0 10px 28px rgba(0,0,0,.16); line-height: 1.6;
}
.dle-toast.bad { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); }
.dle-kbd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); }
`

function Icon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19.5V6.2c0-.7.5-1.2 1.2-1.2H9c1.7 0 3 1.3 3 3v11.3c0-1.4-1.1-2.5-2.5-2.5H4Z" />
      <path d="M20 19.5V6.2c0-.7-.5-1.2-1.2-1.2H15c-1.7 0-3 1.3-3 3v11.3c0-1.4 1.1-2.5 2.5-2.5H20Z" />
      <path d="M9.6 13.6 12 7.4l2.4 6.2" />
      <path d="M10.4 11.6h3.2" />
    </svg>
  )
}

async function api(path, body) {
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

function makeAttemptId() {
  return globalThis.crypto?.randomUUID?.() || `a-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function speak(text, accent) {
  try {
    const synth = window.speechSynthesis
    if (!synth) return
    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const lang = accent === 'en-GB' ? 'en-GB' : 'en-US'
    utterance.lang = lang
    utterance.rate = 0.92
    const voices = synth.getVoices()
    const voice = voices.find(item => item.lang === lang) || voices.find(item => item.lang?.startsWith('en'))
    if (voice) utterance.voice = voice
    synth.speak(utterance)
  } catch {
    // Speech is a nicety; never block the learning flow on it.
  }
}

function Speaker({ text, accent }) {
  return (
    <button className="dle-speaking" type="button" title="朗读" onClick={() => speak(text, accent)}>
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" />
        <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
        <path d="M18.2 6.7a7.5 7.5 0 0 1 0 10.6" />
      </svg>
    </button>
  )
}

function splitBlank(sentence, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`\\b${escaped}\\b`, 'i').exec(sentence)
  if (!match) return [{ text: sentence }]
  return [
    { text: sentence.slice(0, match.index) },
    { blank: true },
    { text: sentence.slice(match.index + match[0].length) },
  ]
}

function blankWidth(word) {
  return `${Math.max(4, Math.min(16, word.length + 1))}ch`
}

function ReadPane({ state, onRecognised, onKnown, onToast, busy }) {
  const { settings } = state
  const entries = state.today.entries
  const [revealed, setRevealed] = useState(false)
  const pending = entries.filter(entry => !entry.recognised)
  const current = pending[0]

  useEffect(() => setRevealed(false), [current?.w])

  if (!current) {
    return (
      <div className="dle-empty">
        今天的词都认过了。<br />
        去「拼写」把它们写出来，或者直接看「成文」。
      </div>
    )
  }

  return (
    <div>
      <div className="dle-taskbar">
        <span>认读 · 还剩 {pending.length} 个</span>
        <span>{current.kind === 'new' ? '新词' : current.recognitionOnly ? '复习 · 认识即可' : '复习词'}</span>
      </div>
      <div className="dle-card dle-word-card">
        <div className="dle-word">{current.w}</div>
        <div className="dle-phonetic">
          <span>/{current.p || '—'}/</span>
          <Speaker text={current.w} accent={settings.accent} />
        </div>
        <div className="dle-meaning" style={{ visibility: revealed ? 'visible' : 'hidden' }}>
          {current.t || '暂无释义'}
        </div>
        <div className="dle-actions">
          {!revealed && (
            <button className="dle-btn" type="button" onClick={() => setRevealed(true)}>
              看释义
            </button>
          )}
          <button className="dle-btn primary" type="button" disabled={busy} onClick={() => onRecognised(current.w)}>
            记下了
          </button>
          <button className="dle-btn quiet" type="button" disabled={busy} onClick={() => onKnown(current.w)}>
            已会，跳过
          </button>
        </div>
      </div>
      <div className="dle-trans" style={{ textAlign: 'center' }}>
        先在心里读一遍；<span className="dle-kbd">已会</span> 的词 30 天后再见，不考拼写。
      </div>
    </div>
  )
}

function SpellPane({ state, draft, setDraft, onGraded, onToast, busy, setBusy, queue, setQueue, index, setIndex, requeued, setRequeued }) {
  const { settings } = state
  const [attempts, setAttempts] = useState(0)
  const [hint, setHint] = useState(0)
  const [feedback, setFeedback] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [sentence, setSentence] = useState(null)
  const [sentenceLoading, setSentenceLoading] = useState(false)
  const inputRef = useRef(null)
  const submittingRef = useRef(false)
  const attemptRef = useRef(null)
  const timerRef = useRef(null)

  const word = queue[index]

  useEffect(() => {
    clearTimeout(timerRef.current)
    timerRef.current = null
    submittingRef.current = false
    attemptRef.current = null
    setAttempts(0)
    setHint(0)
    setFeedback(null)
    setRevealed(false)
    setSentence(null)
    setDraft('')
    inputRef.current?.focus()
    return () => {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [word, setDraft])

  useEffect(() => {
    if (!word) return
    const cached = state.today.entries.find(entry => entry.w === word)?.sentence
    if (cached) {
      setSentence(cached)
      return
    }
    let alive = true
    setSentenceLoading(true)
    api('/sentence', { word })
      .then(result => {
        if (alive) setSentence(result.sentence)
      })
      .catch(error => {
        if (alive) onToast(error.message, true)
      })
      .finally(() => {
        if (alive) setSentenceLoading(false)
      })
    return () => {
      alive = false
    }
  }, [word, state.today.entries, onToast])

  const finish = useCallback(
    async rating => {
      if (!word) return
      submittingRef.current = true
      setBusy(true)
      try {
        await onGraded(word, rating, attemptRef.current)
        setDraft('')
        setIndex(current => current + 1)
      } catch (error) {
        submittingRef.current = false
        onToast(error.message, true)
      } finally {
        setBusy(false)
      }
    },
    [word, onGraded, onToast, setBusy, setDraft, setIndex],
  )

  const submit = useCallback(
    rating => {
      if (!word || submittingRef.current) return
      attemptRef.current = makeAttemptId()
      finish(rating)
    },
    [word, finish],
  )

  const check = useCallback(() => {
    if (!word || revealed || submittingRef.current) return
    const value = draft.trim().toLowerCase()
    if (value === word.toLowerCase()) {
      const rating = attempts === 0 && hint === 0 ? 3 : 2
      submittingRef.current = true
      attemptRef.current = makeAttemptId()
      setFeedback({ ok: true, text: '对了，进入下一个词。' })
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        finish(rating)
      }, 520)
      return
    }
    const next = attempts + 1
    setAttempts(next)
    if (next >= 3) {
      setRevealed(true)
      setFeedback({ ok: false, text: `正确答案：${word}` })
      if (!requeued.has(word)) {
        setRequeued(previous => new Set(previous).add(word))
        setQueue(previous => [...previous, word])
      }
      return
    }
    setFeedback({ ok: false, text: next === 1 ? '还不对，再想想。' : '再试一次，或者用提示。' })
    inputRef.current?.focus()
  }, [word, revealed, draft, attempts, hint, finish, requeued, setQueue, setRequeued])

  const nextHint = useCallback(() => {
    if (!word || revealed || submittingRef.current) return
    const level = Math.min(3, hint + 1)
    setHint(level)
    if (level >= 3) {
      setRevealed(true)
      setFeedback({ ok: false, text: `正确答案：${word}` })
      if (!requeued.has(word)) {
        setRequeued(previous => new Set(previous).add(word))
        setQueue(previous => [...previous, word])
      }
    }
  }, [word, revealed, hint, requeued, setQueue, setRequeued])

  if (!word) {
    return (
      <div className="dle-empty">
        今天的拼写都完成了。<br />
        去「成文」看看这些词连起来是什么样子。
      </div>
    )
  }

  const done = state.today.entries.filter(entry => entry.spelled || entry.recognitionOnly).length
  const total = state.today.entries.length

  const entry = state.today.entries.find(item => item.w === word)
  const blankInput = () => (
    <input
      ref={inputRef}
      className="dle-blank"
      style={{ width: blankWidth(word) }}
      value={revealed ? word : draft}
      data-state={feedback?.ok ? 'ok' : attempts > 0 && !revealed ? 'bad' : undefined}
      placeholder={hint >= 1 ? `${word[0]}${'_'.repeat(Math.max(0, word.length - 1))}` : ''}
      disabled={revealed || busy}
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      onChange={event => setDraft(event.target.value)}
      onKeyDown={event => {
        if (event.key === 'Enter') {
          event.preventDefault()
          check()
        }
      }}
    />
  )

  return (
    <div>
      <div className="dle-taskbar">
        <span>拼写 · {Math.min(index + 1, queue.length)}/{queue.length}</span>
        <span>今日完成 {done}/{total}</span>
      </div>
      <div className="dle-card">
        {sentenceLoading && (
          <div className="dle-loading">
            <span className="dle-dot" />
            <span className="dle-dot" />
            <span className="dle-dot" />
            正在为这个词造一个句子…
          </div>
        )}
        {sentence && (
          <div className="dle-sentence">
            {splitBlank(sentence.s, word).map((piece, i) => (piece.blank ? <React.Fragment key="blank">{blankInput()}</React.Fragment> : <span key={`t${i}`}>{piece.text}</span>))}
          </div>
        )}
        {sentence && <div className="dle-trans">{sentence.t}</div>}
        {!sentenceLoading && !sentence && (
          <div>
            <div className="dle-taskbar" style={{ marginBottom: 10 }}>
              <span>例句暂时生成不了，先将这个词拼出来</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {blankInput()}
              <span className="dle-trans" style={{ marginTop: 0 }}>{entry?.t?.split('\n')[0]}</span>
            </div>
          </div>
        )}
        {hint >= 2 && <div className="dle-trans">释义：{entry?.t}</div>}
        <div className={`dle-feedback ${feedback ? (feedback.ok ? 'ok' : 'bad') : ''}`}>{feedback?.text}</div>
        <div className="dle-actions" style={{ justifyContent: 'flex-start' }}>
          {!revealed && (
            <>
              <button className="dle-btn primary" type="button" disabled={busy || sentenceLoading} onClick={check}>
                检查 <span className="dle-kbd">↵</span>
              </button>
              <button className="dle-btn" type="button" disabled={busy || hint >= 3} onClick={nextHint}>
                提示 {hint}/3
              </button>
            </>
          )}
          {revealed && (
            <button className="dle-btn primary" type="button" disabled={busy} onClick={() => submit(1)}>
              下一词
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function WritePane({ state, onToast, busy, setBusy, refresh }) {
  const { settings } = state
  const article = state.today.article
  const [showingTranslation, setShowingTranslation] = useState(false)
  const [picked, setPicked] = useState(null)
  const words = state.today.entries.map(entry => entry.w)

  useEffect(() => setShowingTranslation(false), [article?.createdAt])

  const generate = async force => {
    if (busy) return
    setBusy(true)
    try {
      await api('/article', { force })
      await refresh()
      onToast(force ? '换了一个版本' : '文章生成好了', false)
    } catch (error) {
      onToast(error.message, true)
    } finally {
      setBusy(false)
    }
  }

  const paragraphs = useMemo(() => {
    if (!article?.text) return []
    return String(article.text).split(/\n{2,}/).filter(Boolean)
  }, [article?.text])

  const mark = useMemo(() => {
    if (!article?.text) return null
    const escaped = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    if (!escaped.length) return null
    return new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi')
  }, [article?.text, words])

  const renderParagraph = paragraph => {
    if (!mark) return paragraph
    const nodes = []
    let last = 0
    let key = 0
    let match
    mark.lastIndex = 0
    while ((match = mark.exec(paragraph))) {
      nodes.push(paragraph.slice(last, match.index))
      const hit = state.today.entries.find(entry => entry.w.toLowerCase() === match[1].toLowerCase())
      nodes.push(
        <button key={`w${key++}`} className="dle-wordmark" type="button" onClick={() => setPicked(hit || { w: match[1], p: '', t: '' })}>
          {match[0]}
        </button>,
      )
      last = match.index + match[0].length
    }
    nodes.push(paragraph.slice(last))
    return nodes
  }

  if (!article) {
    return (
      <div className="dle-card dle-empty" style={{ borderStyle: 'dashed' }}>
        把今天的 {state.today.entries.length} 个词编进一个小故事。<br />
        每个词会在语境里再出现一次，中文翻译可随时展开。
        <div className="dle-actions">
          <button className="dle-btn primary" type="button" disabled={busy || !state.model?.ready} onClick={() => generate(false)}>
            {busy ? '正在写…' : '生成今天的文章'}
          </button>
        </div>
        {!state.model?.ready && <div style={{ marginTop: 12, fontSize: 12 }}>还没有可用的模型配置，故事暂时生成不了。</div>}
      </div>
    )
  }

  return (
    <div>
      {busy && (
        <div className="dle-loading" style={{ marginBottom: 14 }}>
          <span className="dle-dot" />
          <span className="dle-dot" />
          <span className="dle-dot" />
          正在重写这个故事…
        </div>
      )}
      <div className="dle-card">
        <h2 className="dle-article-title">{article.title}</h2>
        <div className="dle-article-text">{paragraphs.map((paragraph, i) => <p key={i}>{renderParagraph(paragraph)}</p>)}</div>
        {Array.isArray(article.missing) && article.missing.length > 0 && (
          <div className="dle-trans" style={{ marginTop: 14 }}>
            这次没用上：{article.missing.join('、')}（可以点「重新生成」再试）
          </div>
        )}
        <div className="dle-article-foot">
          <button className="dle-btn" type="button" onClick={() => setShowingTranslation(value => !value)}>
            {showingTranslation ? '收起中文' : '看中文'}
          </button>
          <button className="dle-btn" type="button" disabled={busy} onClick={() => generate(true)}>
            重新生成
          </button>
        </div>
        {showingTranslation && <div className="dle-translation">{article.translation}</div>}
      </div>
      {picked && (
        <div className="dle-mask" onClick={() => setPicked(null)}>
          <div className="dle-sheet" style={{ width: 'min(420px, 100%)' }} onClick={event => event.stopPropagation()}>
            <h3>{picked.w}</h3>
            <div className="dle-phonetic" style={{ marginTop: 6 }}>
              <span>/{picked.p || '—'}/</span>
              <Speaker text={picked.w} accent={settings.accent} />
            </div>
            <div className="dle-meaning" style={{ marginTop: 14 }}>{picked.t}</div>
          </div>
        </div>
      )}
    </div>
  )
}

function SettingsSheet({ state, onClose, onSaved, onToast, busy, setBusy }) {
  const [settings, setSettings] = useState(state.settings)
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState(null)

  const save = async patch => {
    const next = { ...settings, ...patch }
    setSettings(next)
    setBusy(true)
    try {
      const result = await api('/settings', patch)
      onSaved(result.state)
    } catch (error) {
      onToast(error.message, true)
      setSettings(state.settings)
    } finally {
      setBusy(false)
    }
  }

  const exportDay = async () => {
    setExporting(true)
    try {
      const result = await api('/export', { dir: settings.exportDir })
      setExported(result.path)
      onToast(`已导出到 ${result.path}`, false)
    } catch (error) {
      onToast(error.message, true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="dle-mask" onClick={onClose}>
      <div className="dle-sheet" onClick={event => event.stopPropagation()}>
        <h3>学习设置</h3>
        <p className="hint">每天的词数和词库范围从明天开始生效；今天的词单保持不变。</p>

        <div className="dle-field">
          <label>每日新词</label>
          <div className="dle-chips">
            {COUNTS.map(count => (
              <button key={count} className="dle-chip" data-on={settings.dailyCount === count ? '1' : '0'} type="button" onClick={() => save({ dailyCount: count })}>
                {count}
              </button>
            ))}
          </div>
        </div>

        <div className="dle-field">
          <label>词库范围</label>
          <div className="dle-chips">
            {TAGS.map(([tag, label]) => (
              <button key={tag} className="dle-chip" data-on={settings.tag === tag ? '1' : '0'} type="button" onClick={() => save({ tag })}>
                {label} · {state.bankMeta?.[tag] || 0}
              </button>
            ))}
          </div>
        </div>

        <div className="dle-field">
          <label>发音</label>
          <div className="dle-chips">
            <button className="dle-chip" data-on={settings.accent === 'en-US' ? '1' : '0'} type="button" onClick={() => save({ accent: 'en-US' })}>
              美音
            </button>
            <button className="dle-chip" data-on={settings.accent === 'en-GB' ? '1' : '0'} type="button" onClick={() => save({ accent: 'en-GB' })}>
              英音
            </button>
            <button className="dle-chip" type="button" onClick={() => speak('This is how the word sounds.', settings.accent)}>
              试听
            </button>
          </div>
        </div>

        <div className="dle-field">
          <label>导出目录（今日词单 + 文章 + 错词本）</label>
          <input className="dle-input" value={settings.exportDir} onChange={event => setSettings({ ...settings, exportDir: event.target.value })} onBlur={() => save({ exportDir: settings.exportDir })} />
        </div>

        <div className="dle-field" style={{ marginBottom: 10 }}>
          <label>当前配置</label>
          <div className="dle-row">
            <span>复习算法</span>
            <span>FSRS · 目标保持率 {Math.round(settings.retention * 100)}%</span>
          </div>
          <div className="dle-row">
            <span>生成模型</span>
            <span>{state.model?.ready ? `${state.model.provider} / ${state.model.model}` : '未配置'}</span>
          </div>
          <div className="dle-row">
            <span>已学词数</span>
            <span>{state.stats.learned} 个 · 待复习 {state.stats.due} 个</span>
          </div>
          {exported && (
            <div className="dle-row">
              <span>上次导出</span>
              <span style={{ wordBreak: 'break-all' }}>{exported}</span>
            </div>
          )}
        </div>

        <div className="dle-sheet-foot">
          <button className="dle-btn" type="button" disabled={exporting || busy} onClick={exportDay}>
            {exporting ? '导出中…' : '导出今天'}
          </button>
          <button className="dle-btn primary" type="button" onClick={onClose}>
            完成
          </button>
        </div>
      </div>
    </div>
  )
}

function WrongBook({ onClose, accent }) {
  const [words, setWords] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    api('/wrongbook')
      .then(result => {
        if (alive) setWords(result.words)
      })
      .catch(err => {
        if (alive) setError(err.message)
      })
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="dle-mask" onClick={onClose}>
      <div className="dle-sheet" onClick={event => event.stopPropagation()}>
        <h3>错词本</h3>
        <p className="hint">拼写连续三次没写对的词会留在这里，优先回到复习。</p>
        {error && <div className="dle-empty">{error}</div>}
        {!words && !error && <div className="dle-loading"><span className="dle-dot" /><span className="dle-dot" /><span className="dle-dot" />读取中…</div>}
        {words && words.length === 0 && <div className="dle-empty">还没有错词。保持住。</div>}
        {words && words.length > 0 && words.map(word => (
          <div key={word.w} className="dle-row">
            <div>
              <b>{word.w}</b>
              <div style={{ fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginTop: 2 }}>/{word.p || '—'}/ · {word.t.replace(/\n/g, ' ')}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 11, color: 'var(--dsw-alias-state-error-primary)' }}>错 {word.wrong}</span>
              <Speaker text={word.w} accent={accent} />
            </div>
          </div>
        ))}
        <div className="dle-sheet-foot">
          <button className="dle-btn primary" type="button" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  )
}

export function Page() {
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('read')
  const [sheet, setSheet] = useState(null)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [queue, setQueue] = useState([])
  const [index, setIndex] = useState(0)
  const [requeued, setRequeued] = useState(() => new Set())
  const [draft, setDraft] = useState('')

  const notify = useCallback((message, bad = false) => {
    setToast({ message, bad })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(timer)
  }, [toast])

  const refresh = useCallback(async () => {
    try {
      const next = await api('/state')
      setState(next)
      setError(null)
      return next
    } catch (err) {
      setError(err.message)
      return null
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (!state) return
    const words = state.today.entries.filter(entry => !entry.spelled && !entry.recognitionOnly).map(entry => entry.w)
    setQueue(words)
    setIndex(0)
    setRequeued(new Set())
  }, [state?.dayKey, state?.today?.total])

  // Land on the step the day still needs, once per day, without yanking the
  // tab back when the learner switches around on purpose.
  const landedRef = useRef(null)
  useEffect(() => {
    if (!state || landedRef.current === state.dayKey) return
    landedRef.current = state.dayKey
    const entries = state.today.entries
    const readLeft = entries.filter(entry => !entry.recognised).length
    const spellLeft = entries.filter(entry => !entry.spelled && !entry.recognitionOnly).length
    if (readLeft > 0) setTab('read')
    else if (spellLeft > 0) setTab('spell')
    else if (entries.length > 0) setTab('write')
  }, [state])

  const applyState = useCallback(next => {
    if (next) setState(next)
    return next
  }, [])

  const handleRecognised = useCallback(
    async word => {
      setBusy(true)
      try {
        await api('/recognised', { word })
        await refresh()
      } catch (err) {
        notify(err.message, true)
      } finally {
        setBusy(false)
      }
    },
    [refresh, notify],
  )

  const handleKnown = useCallback(
    async word => {
      setBusy(true)
      try {
        const result = await api('/known', { word })
        applyState(result)
        const position = queue.indexOf(word)
        if (position >= 0) {
          setQueue(previous => previous.filter(item => item !== word))
          setIndex(current => (position < current ? current - 1 : current))
        }
      } catch (err) {
        notify(err.message, true)
      } finally {
        setBusy(false)
      }
    },
    [applyState, notify, queue, setIndex, setQueue],
  )

  const handleGraded = useCallback(
    async (word, rating, attemptId) => {
      const result = await api('/grade', { word, rating, attemptId })
      setState(result)
      return result
    },
    [],
  )

  const openTab = useCallback(
    next => {
      setTab(next)
      if (next === 'spell') {
        const words = state?.today?.entries.filter(entry => !entry.spelled && !entry.recognitionOnly).map(entry => entry.w) || []
        if (queue.length === 0 && words.length) setQueue(words)
      }
    },
    [state, queue.length],
  )

  if (error && !state) {
    return (
      <div className="dle-root">
        <div className="dle-inner">
          <div className="dle-empty">
            英语学习暂时打不开。<br />
            {error}
            <div className="dle-actions">
              <button className="dle-btn primary" type="button" onClick={() => { setError(null); refresh() }}>重试</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!state) {
    return (
      <div className="dle-root">
        <div className="dle-inner">
          <div className="dle-empty"><span className="dle-dot" style={{ display: 'inline-block', marginRight: 8 }} />正在准备今天的词单…</div>
        </div>
      </div>
    )
  }

  const entries = state.today.entries
  const readLeft = entries.filter(entry => !entry.recognised).length
  const spellLeft = entries.filter(entry => !entry.spelled && !entry.recognitionOnly).length
  const writeState = state.today.article ? '已生成' : '待生成'
  const doneCount = state.today.doneCount
  const total = Math.max(1, state.today.total)
  const percent = state.today.total === 0 ? 100 : Math.round((doneCount / total) * 100)

  return (
    <div className="dle-root">
      <div className="dle-inner">
        <header className="dle-header">
          <div className="dle-brand">
            <div className="dle-logo">A</div>
            <div>
              <h1 className="dle-title">英语学习</h1>
              <p className="dle-sub">
                {state.settings.tag.toUpperCase()} · 每日 {state.settings.dailyCount} 词 · {state.dayKey}
              </p>
            </div>
          </div>
          <div className="dle-head-right">
            <span className="dle-pill">🔥 连续 <b>{state.streaks.current}</b> 天</span>
            <span className="dle-pill">待复习 <b>{state.stats.due}</b></span>
            <button className="dle-icon-btn" type="button" title="错词本" onClick={() => setSheet('wrong')}>
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H18v14.5H6.5A1.5 1.5 0 0 0 5 20Z" />
                <path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H18" />
                <path d="m9.5 11 1.8 1.8L15 9" />
              </svg>
            </button>
            <button className="dle-icon-btn" type="button" title="设置" onClick={() => setSheet('settings')}>
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1Z" />
              </svg>
            </button>
          </div>
        </header>

        <div className="dle-meter"><i style={{ width: `${percent}%` }} /></div>
        <div className="dle-meter-row">
          <span>{state.today.completed ? '今天的词单完成了' : `已完成 ${doneCount}/${state.today.total}`}</span>
          <span>{state.today.completed ? '连续天数已经记上' : '拼完今天所有词算打卡'}</span>
        </div>

        {state.generationError && (
          <div className="dle-toast bad" style={{ position: 'static', transform: 'none', marginTop: 16, maxWidth: 'none' }}>
            上次生成失败：{state.generationError}
          </div>
        )}

        <div className="dle-tabs">
          <button className="dle-tab" data-on={tab === 'read' ? '1' : '0'} type="button" onClick={() => openTab('read')}>
            认读 <small>{readLeft ? `剩 ${readLeft}` : '完成'}</small>
          </button>
          <button className="dle-tab" data-on={tab === 'spell' ? '1' : '0'} type="button" onClick={() => openTab('spell')}>
            拼写 <small>{spellLeft ? `剩 ${spellLeft}` : '完成'}</small>
          </button>
          <button className="dle-tab" data-on={tab === 'write' ? '1' : '0'} type="button" onClick={() => openTab('write')}>
            成文 <small>{writeState}</small>
          </button>
        </div>

        <div className="dle-body">
          {tab === 'read' && (
            <ReadPane state={state} onRecognised={handleRecognised} onKnown={handleKnown} onToast={notify} busy={busy} />
          )}
          {tab === 'spell' && (
            <SpellPane
              state={state}
              draft={draft}
              setDraft={setDraft}
              onGraded={handleGraded}
              onToast={notify}
              busy={busy}
              setBusy={setBusy}
              queue={queue}
              setQueue={setQueue}
              index={index}
              setIndex={setIndex}
              requeued={requeued}
              setRequeued={setRequeued}
            />
          )}
          {tab === 'write' && (
            <WritePane state={state} onToast={notify} busy={busy} setBusy={setBusy} refresh={refresh} />
          )}
        </div>
      </div>

      {sheet === 'settings' && (
        <SettingsSheet state={state} onClose={() => setSheet(null)} onSaved={applyState} onToast={notify} busy={busy} setBusy={setBusy} />
      )}
      {sheet === 'wrong' && (
        <WrongBook onClose={() => setSheet(null)} onToast={notify} accent={state.settings.accent} />
      )}
      {toast && <div className={`dle-toast ${toast.bad ? 'bad' : ''}`}>{toast.message}</div>}
    </div>
  )
}

export const name = 'learn-english'
export const inject = ['slots', 'layout']

export function apply(ctx) {
  if (typeof document !== 'undefined') {
    const style = document.createElement('style')
    style.setAttribute('data-dsh-learn-english', '')
    style.textContent = CSS
    document.head.appendChild(style)
    ctx.effect(() => () => style.remove(), 'learn-english: styles')
  }

  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 40,
        label: () => '英语学习',
      },
      Icon,
    ),
  )

  ctx.slots.inject('main', () =>
    ctx.slots.register(
      {
        name: 'main',
        key: PANEL_ID,
        label: () => '英语学习',
      },
      Page,
    ),
  )
}
