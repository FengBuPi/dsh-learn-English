import React, { useEffect, useMemo, useState } from 'react'

import { api } from './api.js'
import { Modal } from './Modal.jsx'
import { Speaker } from './Speaker.jsx'

export function WritePane({ state, onToast, busy, setBusy, refresh }) {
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
        <Modal onClose={() => setPicked(null)} width="min(420px, 100%)">
            <h3>{picked.w}</h3>
            <div className="dle-phonetic" style={{ marginTop: 6 }}>
              <span>/{picked.p || '—'}/</span>
              <Speaker text={picked.w} accent={settings.accent} />
            </div>
            <div className="dle-meaning" style={{ marginTop: 14 }}>{picked.t}</div>
        </Modal>
      )}
    </div>
  )
}
