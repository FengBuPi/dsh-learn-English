import React from 'react'

import { ReadPane } from './ReadPane.jsx'
import { SettingsSheet } from './SettingsSheet.jsx'
import { SpellPane } from './SpellPane.jsx'
import { WritePane } from './WritePane.jsx'
import { WrongBook } from './WrongBook.jsx'
import { useLearning } from './useLearning.js'

export function Page() {
  const {
    state,
    error,
    tab,
    sheet,
    toast,
    busy,
    queue,
    index,
    requeued,
    draft,
    notify,
    refresh,
    setSheet,
    setBusy,
    setQueue,
    setIndex,
    setRequeued,
    setDraft,
    applyState,
    handleRecognised,
    handleKnown,
    handleGraded,
    openTab,
  } = useLearning()

  if (error && !state) {
    return (
      <div className="dle-root">
        <div className="dle-inner">
          <div className="dle-empty">
            英语学习暂时打不开。<br />
            {error}
            <div className="dle-actions">
              <button className="dle-btn primary" type="button" onClick={refresh}>重试</button>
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
