import React, { useCallback, useEffect, useRef, useState } from 'react'

import { api, makeAttemptId } from './api.js'
import { blankWidth, ratingFor, splitBlank } from './spell.js'

export function SpellPane({ state, draft, setDraft, onGraded, onToast, busy, setBusy, queue, setQueue, index, setIndex, requeued, setRequeued }) {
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

  const loadSentence = useCallback(
    (force = false) => {
      if (!word) return () => {}
      let alive = true
      setSentenceLoading(true)
      api('/sentence', { word, force })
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
    },
    [word, onToast],
  )

  useEffect(() => {
    if (!word) return
    // A request for the previous word must not leave the next word stuck in a
    // loading state, so reset it before checking this word's cache.
    setSentence(null)
    setSentenceLoading(false)
    const cached = state.today.entries.find(entry => entry.w === word)?.sentence
    if (cached) {
      setSentence(cached)
      return
    }
    return loadSentence(false)
  }, [word, state.today.entries, loadSentence])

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
      const rating = ratingFor(attempts, hint)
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
              {sentence && (
                <button className="dle-btn" type="button" disabled={busy || sentenceLoading} onClick={() => loadSentence(true)}>
                  {sentenceLoading ? '换一句中…' : '换一句'}
                </button>
              )}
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
