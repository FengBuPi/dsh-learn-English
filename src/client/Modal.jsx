import React, { useEffect, useRef } from 'react'

/**
 * Shared sheet chrome: overlay click and Escape close it, and focus moves into
 * the dialog instead of staying on the button that opened it.
 */
export function Modal({ onClose, children, width = 'min(560px, 100%)' }) {
  const sheetRef = useRef(null)

  useEffect(() => {
    const onKeyDown = event => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    sheetRef.current?.focus()
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="dle-mask" onClick={onClose}>
      <div
        ref={sheetRef}
        className="dle-sheet"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        style={{ width }}
        onClick={event => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
