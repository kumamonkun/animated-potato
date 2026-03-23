import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('[TCRS ErrorBoundary]', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#f1f5f9', fontFamily: "'Inter', sans-serif", padding: 24
      }}>
        <div style={{ background: 'white', borderRadius: 16, padding: 40, maxWidth: 480, width: '100%', textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>⚠️</div>
          <h2 style={{ margin: '0 0 10px', color: '#1e293b', fontSize: 20, fontWeight: 700 }}>Something went wrong</h2>
          <p style={{ color: '#64748b', fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
            An unexpected error occurred. Your data is safe — please reload the page to continue.
          </p>
          <details style={{ textAlign: 'left', background: '#f8fafc', borderRadius: 8, padding: '10px 14px', marginBottom: 24, fontSize: 12, color: '#64748b' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#475569' }}>Error details</summary>
            <pre style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {this.state.error?.toString()}
            </pre>
          </details>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              onClick={() => window.location.reload()}
              style={{ padding: '10px 24px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              🔄 Reload Page
            </button>
            <button
              onClick={() => { localStorage.clear(); window.location.href = '/login' }}
              style={{ padding: '10px 24px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: 9, fontSize: 14, cursor: 'pointer' }}>
              ↩ Back to Login
            </button>
          </div>
        </div>
      </div>
    )
  }
}
