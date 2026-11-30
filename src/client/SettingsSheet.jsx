import React, { useState } from 'react'

import { COUNTS } from '../../lib/contract.js'
import { api } from './api.js'
import { Modal } from './Modal.jsx'
import { TAG_OPTIONS } from './constants.js'
import { speak } from './speech.js'

export function SettingsSheet({ state, onClose, onSaved, onToast, busy, setBusy }) {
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
    <Modal onClose={onClose}>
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
            {TAG_OPTIONS.map(([tag, label]) => (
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
    </Modal>
  )
}
