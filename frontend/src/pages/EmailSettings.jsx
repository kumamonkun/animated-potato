import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

export default function EmailSettings() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { marginLeft, padding, isMobile } = useLayout()
  const [config, setConfig] = useState({
    enabled: false,
    smtp_host: 'smtp.gmail.com',
    smtp_port: 587,
    smtp_user: '',
    smtp_pass: '',
    smtp_from: 'noreply@triumphantcollege.edu'
  })
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testEmail, setTestEmail] = useState('')
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    if (user.role !== 'hr' && user.role !== 'admin') navigate('/hr')
  }, [])

  function showMsg(text, type = 'success') {
    setMsg({ text, type })
    setTimeout(() => setMsg(null), 4000)
  }

  async function saveSettings() {
    setSaving(true)
    try {
      await api.post('/email/config', config)
      showMsg('Email settings saved! Restart the backend server to apply changes.')
    } catch (err) {
      showMsg(err.response?.data?.detail || 'Failed to save', 'error')
    } finally { setSaving(false) }
  }

  async function sendTest() {
    if (!testEmail) { showMsg('Enter a test email address', 'error'); return }
    setTesting(true)
    try {
      await api.post('/email/test', { email: testEmail })
      showMsg(`Test email sent to ${testEmail}!`)
    } catch (err) {
      showMsg(err.response?.data?.detail || 'Failed to send test email', 'error')
    } finally { setTesting(false) }
  }

  const inp = {
    width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0',
    borderRadius: 9, fontSize: 14, outline: 'none', boxSizing: 'border-box',
    background: 'white', color: '#1e293b', fontFamily: 'inherit'
  }
  const lbl = { display: 'block', fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.4 }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>Email Notifications</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Configure SMTP settings for automated email alerts</p>
        </div>

        {msg && (
          <div style={{
            background: msg.type === 'error' ? '#fee2e2' : '#dcfce7',
            border: `1px solid ${msg.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
            borderRadius: 10, padding: '12px 16px', marginBottom: 20,
            color: msg.type === 'error' ? '#dc2626' : '#16a34a', fontSize: 13, fontWeight: 500
          }}>{msg.type === 'error' ? '⚠️' : '✅'} {msg.text}</div>
        )}

        {/* What gets emailed */}
        <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', marginBottom: 20 }}>
          <h2 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📬 What Gets Emailed</h2>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: 12 }}>
            {[
              { icon: '✅', label: 'Report Approved', desc: 'Staff gets notified when HOD approves their report', color: '#dcfce7', text: '#16a34a' },
              { icon: '❌', label: 'Report Rejected', desc: 'Staff gets notified with reason when report is rejected', color: '#fee2e2', text: '#dc2626' },
              { icon: '✏️', label: 'Changes Requested', desc: 'Staff gets notified with feedback to update report', color: '#ffedd5', text: '#c2410c' },
              { icon: '📋', label: 'Report Submitted', desc: 'HOD gets notified when staff submits a report', color: '#eff6ff', text: '#1d4ed8' },
              { icon: '⏰', label: 'Deadline Reminder', desc: 'Staff gets reminded before submission deadline', color: '#fef9c3', text: '#a16207' },
              { icon: '👋', label: 'Welcome Email', desc: 'New users get login instructions on account creation', color: '#f5f3ff', text: '#7c3aed' },
            ].map(e => (
              <div key={e.label} style={{ background: e.color, borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{e.icon}</div>
                <div style={{ fontWeight: 600, color: e.text, fontSize: 13, marginBottom: 4 }}>{e.label}</div>
                <div style={{ fontSize: 11, color: e.text, opacity: 0.8, lineHeight: 1.5 }}>{e.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* SMTP Config */}
        <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>⚙️ SMTP Configuration</h2>
            {/* Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, color: '#64748b' }}>Email {config.enabled ? 'Enabled' : 'Disabled'}</span>
              <div
                onClick={() => setConfig({ ...config, enabled: !config.enabled })}
                style={{
                  width: 44, height: 24, borderRadius: 99, cursor: 'pointer',
                  background: config.enabled ? '#16a34a' : '#e2e8f0',
                  position: 'relative', transition: 'background 0.2s'
                }}>
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', background: 'white',
                  position: 'absolute', top: 3, transition: 'left 0.2s',
                  left: config.enabled ? 23 : 3, boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                }} />
              </div>
            </div>
          </div>

          {/* Gmail instructions */}
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '14px 16px', marginBottom: 20 }}>
            <div style={{ fontWeight: 600, color: '#92400e', fontSize: 13, marginBottom: 6 }}>📌 Gmail Setup Instructions</div>
            <ol style={{ margin: 0, paddingLeft: 18, color: '#78350f', fontSize: 12, lineHeight: 1.8 }}>
              <li>Go to your Google Account → Security → 2-Step Verification (enable it)</li>
              <li>Then go to Security → App passwords</li>
              <li>Generate an app password for "Mail" → "Windows Computer"</li>
              <li>Use that 16-character password below (not your regular Gmail password)</li>
            </ol>
            <div style={{ marginTop: 8, fontSize: 11, color: '#92400e', opacity: 0.8 }}>
              After saving, update your <code>.env</code> file and restart the backend server.
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={lbl}>SMTP Host</label>
              <input value={config.smtp_host} onChange={e => setConfig({ ...config, smtp_host: e.target.value })} style={inp} placeholder="smtp.gmail.com" />
            </div>
            <div>
              <label style={lbl}>SMTP Port</label>
              <input type="number" value={config.smtp_port} onChange={e => setConfig({ ...config, smtp_port: parseInt(e.target.value) })} style={inp} placeholder="587" />
            </div>
            <div>
              <label style={lbl}>Gmail Address (SMTP Username)</label>
              <input value={config.smtp_user} onChange={e => setConfig({ ...config, smtp_user: e.target.value })} style={inp} placeholder="your_gmail@gmail.com" />
            </div>
            <div>
              <label style={lbl}>App Password (not your Gmail password)</label>
              <input type="password" value={config.smtp_pass} onChange={e => setConfig({ ...config, smtp_pass: e.target.value })} style={inp} placeholder="16-character app password" />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={lbl}>From Address (displayed in emails)</label>
              <input value={config.smtp_from} onChange={e => setConfig({ ...config, smtp_from: e.target.value })} style={inp} placeholder="noreply@triumphantcollege.edu" />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={saveSettings} disabled={saving} style={{
              padding: '10px 24px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer'
            }}>{saving ? 'Saving...' : '💾 Save Settings'}</button>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
              <input
                value={testEmail}
                onChange={e => setTestEmail(e.target.value)}
                placeholder="test@email.com"
                style={{ ...inp, flex: 1 }}
              />
              <button onClick={sendTest} disabled={testing} style={{
                padding: '10px 20px', background: testing ? '#94a3b8' : '#16a34a',
                color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600,
                cursor: testing ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap'
              }}>{testing ? 'Sending...' : '📧 Send Test Email'}</button>
            </div>
          </div>
        </div>

        {/* Env file instructions */}
        <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📄 Manual .env Setup</h2>
          <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: 13 }}>
            You can also directly edit <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>backend/.env</code> and restart the server:
          </p>
          <pre style={{ background: '#1e293b', color: '#e2e8f0', borderRadius: 10, padding: '16px 20px', fontSize: 12, overflowX: 'auto', margin: 0 }}>
{`EMAIL_ENABLED=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_16_char_app_password
SMTP_FROM=noreply@triumphantcollege.edu`}
          </pre>
        </div>
      </div>
    </div>
  )
}
