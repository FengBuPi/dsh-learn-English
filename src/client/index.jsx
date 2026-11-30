import React from 'react'

import { PANEL_ID } from '../../lib/contract.js'
import { Page } from './App.jsx'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { Icon } from './Icon.jsx'
import CSS from './styles.css'

function Root() {
  return (
    <ErrorBoundary>
      <Page />
    </ErrorBoundary>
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
      Root,
    ),
  )
}
