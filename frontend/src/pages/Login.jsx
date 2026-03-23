import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/auth/login', { email, password })
      localStorage.setItem('token', res.data.access_token)
      localStorage.setItem('refresh_token', res.data.refresh_token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      const role = res.data.user.role
      if (role === 'hod' || role === 'hr' || role === 'admin') {
        navigate('/approvals')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: "'Inter', sans-serif" }}>
      {/* Left Panel */}
      <div style={{
        width: '45%', background: 'linear-gradient(135deg, #1e3a5f 0%, #2d6a9f 100%)',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        padding: '60px', color: 'white'
      }}>
        <div style={{ marginBottom: '32px' }}>
          <div style={{
            width: 64, height: 64, background: 'rgba(255,255,255,0.2)', borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, fontWeight: 800, marginBottom: 16
          }}>TC</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, margin: 0, lineHeight: 1.2 }}>Triumphant College</h1>
          <p style={{ fontSize: 16, opacity: 0.8, marginTop: 8 }}>Reporting System</p>
        </div>
        <div style={{ maxWidth: 320 }}>
          {[
            { icon: '📋', title: 'Weekly Reports', desc: 'Submit and track your weekly activity reports' },
            { icon: '✅', title: 'Fast Approvals', desc: 'HODs review and approve reports instantly' },
            { icon: '📊', title: 'KPI Tracking', desc: 'Monitor performance metrics and dashboards' },
          ].map(f => (
            <div key={f.title} style={{ display: 'flex', gap: 16, marginBottom: 24, alignItems: 'flex-start' }}>
              <div style={{ fontSize: 22, marginTop: 2 }}>{f.icon}</div>
              <div>
                <div style={{ fontWeight: 600, marginBottom: 2 }}>{f.title}</div>
                <div style={{ fontSize: 13, opacity: 0.7 }}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#f8fafc', padding: '60px'
      }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <h2 style={{ fontSize: 28, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>Welcome back</h2>
          <p style={{ color: '#64748b', marginBottom: 32, fontSize: 15 }}>Sign in to your TCRS account</p>

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Email Address
              </label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)} required
                placeholder="you@triumphant.edu"
                style={{
                  width: '100%', padding: '12px 16px', border: '1.5px solid #e2e8f0',
                  borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box',
                  transition: 'border-color 0.2s', background: 'white', color: '#1e293b'
                }}
                onFocus={e => e.target.style.borderColor = '#2d6a9f'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
              />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Password
              </label>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)} required
                placeholder="••••••••"
                style={{
                  width: '100%', padding: '12px 16px', border: '1.5px solid #e2e8f0',
                  borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box',
                  background: 'white', color: '#1e293b'
                }}
                onFocus={e => e.target.style.borderColor = '#2d6a9f'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
              />
            </div>

            {error && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8,
                padding: '10px 14px', marginBottom: 16, color: '#dc2626', fontSize: 13
              }}>
                ⚠️ {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '13px', background: loading ? '#94a3b8' : 'linear-gradient(135deg, #1e3a5f, #2d6a9f)',
              color: 'white', border: 'none', borderRadius: 10, fontSize: 15,
              fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'opacity 0.2s', letterSpacing: 0.3
            }}>
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', marginTop: 24 }}>
            <span onClick={() => navigate('/forgot-password')} style={{ color: '#2d6a9f', cursor: 'pointer', fontWeight: 600 }}>Forgot your password?</span>
          </p>
        </div>
      </div>
    </div>
  )
}
