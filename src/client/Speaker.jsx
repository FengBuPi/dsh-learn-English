import React from 'react'

import { speak } from './speech.js'

export function Speaker({ text, accent }) {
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
