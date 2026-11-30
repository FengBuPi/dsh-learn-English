import React, { useEffect, useState } from 'react'

import { Speaker } from './Speaker.jsx'

export function ReadPane({ state, onRecognised, onKnown, onToast, busy }) {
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
