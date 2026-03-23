import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function ForgotPassword() {
  const [step, setStep] = useState('request') // request | reset | done
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [generatedToken, setGeneratedToken] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function requestReset() {
    if (!email) { setError('Please enter your email'); return }
    setLoading(true); setError('')
    try {
      const res = await api.post('/profile/forgot-password', { email })
      if (res.data.token) {
        setGeneratedToken(res.data.token)
      }
      setStep('reset')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to process request')
    } finally { setLoading(false) }
  }

  async function confirmReset() {
    if (!token) { setError('Please enter the reset token'); return }
    if (newPw !== confirmPw) { setError('Passwords do not match'); return }
    if (newPw.length < 6) { setError('Password must be at least 6 characters'); return }
    setLoading(true); setError('')
    try {
      await api.post('/profile/reset-password', { token, new_password: newPw })
      setStep('done')
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid or expired token')
    } finally { setLoading(false) }
  }

  const inp = {
    width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0',
    borderRadius: 9, fontSize: 14, outline: 'none', boxSizing: 'border-box',
    background: 'white', color: '#1e293b', fontFamily: 'inherit'
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: "'Inter', sans-serif" }}>
      <div style={{ background: 'white', borderRadius: 18, padding: 40, width: '100%', maxWidth: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 52, height: 52, background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
            borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', fontWeight: 800, fontSize: 18, margin: '0 auto 12px'
          }}>TC</div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#1e293b' }}>
            {step === 'done' ? 'Password Reset!' : 'Reset Password'}
          </h1>
          <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: 13 }}>
            {step === 'request' && 'Enter your email to receive a reset token'}
            {step === 'reset' && 'Enter the token and your new password'}
            {step === 'done' && 'Your password has been reset successfully'}
          </p>
        </div>

        {/* Step indicators */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 24 }}>
          {['request', 'reset', 'done'].map((s, i) => (
            <div key={s} style={{
              flex: 1, height: 4, borderRadius: 99,
              background: ['request', 'reset', 'done'].indexOf(step) >= i ? '#1e3a5f' : '#e2e8f0'
            }} />
          ))}
        </div>

        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#dc2626', fontSize: 13 }}>
            ⚠️ {error}
          </div>
        )}

        {/* Step 1: Request */}
        {step === 'request' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                style={inp} placeholder="you@triumphant.edu"
                onKeyDown={e => e.key === 'Enter' && requestReset()} />
            </div>
            <button onClick={requestReset} disabled={loading} style={{
              padding: '12px', background: loading ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: 'white', border: 'none', borderRadius: 9, fontSize: 14,
              fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer'
            }}>
              {loading ? 'Processing...' : 'Get Reset Token →'}
            </button>
          </div>
        )}

        {/* Step 2: Reset */}
        {step === 'reset' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {generatedToken && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#16a34a', marginBottom: 6 }}>✅ Your Reset Token (prototype mode):</div>
                <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#1e293b', wordBreak: 'break-all', background: 'white', padding: '8px 10px', borderRadius: 6, border: '1px solid #bbf7d0' }}>
                  {generatedToken}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>In production, this would be sent to your email.</div>
                <button onClick={() => setToken(generatedToken)} style={{
                  marginTop: 8, padding: '5px 12px', background: '#16a34a', color: 'white',
                  border: 'none', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer'
                }}>Auto-fill Token</button>
              </div>
            )}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Reset Token</label>
              <input value={token} onChange={e => setToken(e.target.value)} style={inp} placeholder="Paste your reset token" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>New Password</label>
              <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} style={inp} placeholder="••••••••" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Confirm New Password</label>
              <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} style={inp} placeholder="••••••••" />
              {newPw && confirmPw && newPw !== confirmPw && (
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#dc2626' }}>Passwords do not match</p>
              )}
            </div>
            <button onClick={confirmReset} disabled={loading} style={{
              padding: '12px', background: loading ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: 'white', border: 'none', borderRadius: 9, fontSize: 14,
              fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer'
            }}>
              {loading ? 'Resetting...' : '🔒 Reset Password'}
            </button>
          </div>
        )}

        {/* Step 3: Done */}
        {step === 'done' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
            <p style={{ color: '#475569', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
              Your password has been reset successfully. You can now log in with your new password.
            </p>
            <button onClick={() => navigate('/login')} style={{
              padding: '12px 32px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: 'white', border: 'none', borderRadius: 9, fontSize: 14,
              fontWeight: 600, cursor: 'pointer'
            }}>Go to Login →</button>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <span onClick={() => navigate('/login')} style={{ color: '#64748b', fontSize: 13, cursor: 'pointer' }}>
            ← Back to Login
          </span>
        </div>
      </div>
    </div>
  )
}
