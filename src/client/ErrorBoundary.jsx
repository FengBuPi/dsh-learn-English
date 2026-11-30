import React from 'react'

export class ErrorBoundary extends React.Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('learn-english client error', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="dle-root">
          <div className="dle-inner">
            <div className="dle-empty">
              英语学习出了点问题。<br />
              {this.state.error.message}
              <div className="dle-actions">
                <button className="dle-btn primary" type="button" onClick={() => this.setState({ error: null })}>重试</button>
              </div>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
