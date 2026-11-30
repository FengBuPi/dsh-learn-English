import React, { useEffect, useState } from 'react'

import { api } from './api.js'
import { Modal } from './Modal.jsx'
import { Speaker } from './Speaker.jsx'

export function WrongBook({ onClose, accent }) {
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
    <Modal onClose={onClose}>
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
    </Modal>
  )
}
