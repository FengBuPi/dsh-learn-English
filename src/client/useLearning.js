import { useCallback, useEffect, useRef, useState } from 'react'

import { api } from './api.js'
import { buildQueue, moveQueueAfterKnown } from './spell.js'

/**
 * One place for the server state, the current tab, the spelling queue, and the
 * commands that mutate them. Panes stay presentational and receive callbacks.
 */
export function useLearning() {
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

  // Refresh when the 04:00 learning day rolls over, and when the panel becomes
  // visible again after the laptop slept through the boundary.
  useEffect(() => {
    if (!state?.dayKey) return
    const now = new Date()
    const next = new Date(now)
    next.setHours(4, 0, 0, 0)
    if (next <= now) next.setDate(next.getDate() + 1)
    const timer = setTimeout(() => refresh(), next.getTime() - now.getTime() + 1000)
    return () => clearTimeout(timer)
  }, [state?.dayKey, refresh])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  // A new day (or a changed word-list size) starts a fresh spelling queue. The
  // queue is intentionally not rebuilt after every grade: SpellPane owns its
  // position while the learner is in the middle of a word.
  useEffect(() => {
    if (!state) return
    setQueue(buildQueue(state.today.entries))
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
        const moved = moveQueueAfterKnown(queue, index, word)
        setQueue(moved.queue)
        setIndex(moved.index)
      } catch (err) {
        notify(err.message, true)
      } finally {
        setBusy(false)
      }
    },
    [applyState, notify, queue, index],
  )

  const handleGraded = useCallback(async (word, rating, attemptId) => {
    const result = await api('/grade', { word, rating, attemptId })
    setState(result)
    return result
  }, [])

  const openTab = useCallback(
    next => {
      setTab(next)
      if (next === 'spell') {
        const words = state?.today?.entries ? buildQueue(state.today.entries) : []
        if (queue.length === 0 && words.length) setQueue(words)
      }
    },
    [state, queue.length],
  )

  return {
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
    setTab,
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
  }
}
