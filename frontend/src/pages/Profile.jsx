import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

const ROLE_CONFIG = {
  staff:  { label: 'Staff',     color: '#1d4ed8', bg: '#eff6ff',  icon: '👨‍🏫' },
  hod:    { label: 'HOD',       color: '#16a34a', bg: '#f0fdf4',  icon: '👨‍💼' },
  hr:     { label: 'HR',        color: '#9333ea', bg: '#fdf4ff',  icon: '👩‍💼' },
  admin:  { label: 'Admin',     color: '#e11d48', bg: '#fff1f2',  icon: '🛡️'  },
}

export default function Profile() {
  const navigate = useNavigate()
  const { marginLeft, padding, isMobile } = useLayout()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('profile')
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')

  useEffect(() => {
    api.get('/profile/me')
      .then(res => {
        setProfile(res.data)
        setFullName(res.data.full_name || '')
        setPhone(res.data.phone || '')
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function saveProfile() {
    setSaving(true); setError(''); setSuccess('')
    try {
      const res = await api.patch('/profile/me', { full_name: fullName, phone })
      setProfile(p => ({ ...p, full_name: res.data.full_name, phone: res.data.phone }))
      const stored = JSON.parse(localStorage.getItem('user') || '{}')
      localStorage.setItem('user', JSON.stringify({ ...stored, full_name: res.data.full_name }))
      setSuccess('Profile updated successfully!')
    } catch (err) { setError(err.response?.data?.detail || 'Failed to update') }
    finally { setSaving(false) }
  }

  async function changePassword() {
    setError(''); setSuccess('')
    if (newPw !== confirmPw) { setError('Passwords do not match'); return }
    if (newPw.length < 6) { setError('Password must be at least 6 characters'); return }
    setSaving(true)
    try {
      await api.post('/profile/change-password', { current_password: currentPw, new_password: newPw })
      setSuccess('Password changed successfully!')
      setCurrentPw(''); setNewPw(''); setConfirmPw('')
    } catch (err) { setError(err.response?.data?.detail || 'Failed to change password') }
    finally { setSaving(false) }
  }

  const initials = profile?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?'
  const rc = ROLE_CONFIG[profile?.role] || ROLE_CONFIG.staff

  const inp = {
    width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0',
    borderRadius: 9, fontSize: 14, outline: 'none', boxSizing: 'border-box',
    background: 'white', color: '#1e293b', fontFamily: 'inherit'
  }
  const lbl = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>My Profile</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Manage your account, settings and preferences</p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: 80 }}>Loading...</div>
        ) : (
          <>
            {/* ── Role Banner ── */}
            <div style={{
              background: `linear-gradient(135deg, #1e3a5f, #2d6a9f)`,
              borderRadius: 14, padding: '20px 24px', marginBottom: 20,
              display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap'
            }}>
              <div style={{ width: 64, height: 64, background: 'rgba(255,255,255,0.15)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: 22, flexShrink: 0 }}>
                {initials}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: 'white', fontWeight: 700, fontSize: 18 }}>{profile?.full_name}</div>
                <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 2 }}>{profile?.email}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <span style={{ background: rc.bg, color: rc.color, padding: '3px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                    {rc.icon} {rc.label}
                  </span>
                  {profile?.department_name && (
                    <span style={{ background: 'rgba(255,255,255,0.15)', color: 'white', padding: '3px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                      🏢 {profile.department_name}{profile.department_campus ? ` · ${profile.department_campus}` : ''}
                    </span>
                  )}
                  <span style={{
                    background: profile?.status === 'active' ? '#dcfce7' : '#fee2e2',
                    color: profile?.status === 'active' ? '#16a34a' : '#dc2626',
                    padding: '3px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600
                  }}>
                    {profile?.status === 'active' ? '● Active' : '● Inactive'}
                  </span>
                </div>
              </div>
              <div style={{ textAlign: isMobile ? 'left' : 'right' }}>
                <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 }}>Staff No</div>
                <div style={{ color: 'white', fontWeight: 700, fontSize: 16 }}>{profile?.staff_no}</div>
              </div>
            </div>


            {/* ── Role-Specific Stats ── */}
            {profile?.stats && profile.role === 'staff' && (
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
                {[
                  { label: 'Total Reports', value: profile.stats.total_reports, color: '#1e3a5f', icon: '📋' },
                  { label: 'Approved', value: profile.stats.approved, color: '#16a34a', icon: '✅' },
                  { label: 'Total Hours', value: `${profile.stats.total_approved_hours}h`, color: '#7c3aed', icon: '⏱️' },
                  { label: 'This Week', value: profile.stats.this_week_submitted ? '✓ Done' : profile.stats.this_week_status === 'draft' ? '📝 Draft' : '⚠️ Missing', color: profile.stats.this_week_submitted ? '#16a34a' : '#d97706', icon: '📅' },
                ].map(s => (
                  <div key={s.label} style={{ background: 'white', borderRadius: 12, padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            {profile?.stats && profile.role === 'hod' && (
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
                {[
                  { label: 'Dept Staff', value: profile.stats.dept_staff_count, color: '#1e3a5f', icon: '👥' },
                  { label: 'Dept Pending', value: profile.stats.dept_pending_approvals, color: '#d97706', icon: '⏳', link: '/approvals' },
                  { label: 'Approvals Done', value: profile.stats.approvals_done, color: '#16a34a', icon: '✅' },
                  { label: 'My Reports', value: profile.stats.own_reports, color: '#7c3aed', icon: '📋' },
                ].map(s => (
                  <div key={s.label} onClick={s.link ? () => navigate(s.link) : undefined}
                    style={{ background: 'white', borderRadius: 12, padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.07)', cursor: s.link ? 'pointer' : 'default' }}
                    onMouseEnter={e => { if (s.link) e.currentTarget.style.background = '#f8fafc' }}
                    onMouseLeave={e => { if (s.link) e.currentTarget.style.background = 'white' }}>
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            {profile?.stats && (profile.role === 'hr' || profile.role === 'admin') && (
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
                {[
                  { label: 'Total Staff', value: profile.stats.total_staff, color: '#1e3a5f', icon: '👥', link: '/users' },
                  { label: 'Pending Approvals', value: profile.stats.pending_approvals, color: '#d97706', icon: '⏳', link: '/approvals' },
                  { label: 'Compliance Rate', value: `${profile.stats.compliance_rate}%`, color: '#16a34a', icon: '📊', link: '/hr' },
                  { label: 'Departments', value: profile.stats.total_departments, color: '#7c3aed', icon: '🏢', link: '/users' },
                ].map(s => (
                  <div key={s.label} onClick={() => navigate(s.link)}
                    style={{ background: 'white', borderRadius: 12, padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.07)', cursor: 'pointer' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                    onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            )}


            {/* ── Quick Actions (role-specific) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 20, marginBottom: 20 }}>

              {/* Edit Profile + Password */}
              <div style={{ background: 'white', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', borderBottom: '2px solid #f1f5f9' }}>
                  {[{ key: 'profile', label: '👤 Edit Profile' }, { key: 'password', label: '🔒 Change Password' }].map(t => (
                    <div key={t.key} onClick={() => { setTab(t.key); setError(''); setSuccess('') }}
                      style={{ padding: '14px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer', color: tab === t.key ? '#1e3a5f' : '#94a3b8', borderBottom: tab === t.key ? '2px solid #1e3a5f' : '2px solid transparent', marginBottom: -2 }}>
                      {t.label}
                    </div>
                  ))}
                </div>
                <div style={{ padding: 20 }}>
                  {success && <div style={{ background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#16a34a', fontSize: 13 }}>✅ {success}</div>}
                  {error && <div style={{ background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#dc2626', fontSize: 13 }}>⚠️ {error}</div>}

                  {tab === 'profile' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div><label style={lbl}>Full Name</label><input value={fullName} onChange={e => setFullName(e.target.value)} style={inp} /></div>
                      <div><label style={lbl}>Email</label><input value={profile?.email || ''} disabled style={{ ...inp, background: '#f8fafc', color: '#94a3b8', cursor: 'not-allowed' }} /><p style={{ margin: '3px 0 0', fontSize: 11, color: '#94a3b8' }}>Contact admin to change email</p></div>
                      <div><label style={lbl}>Phone</label><input value={phone} onChange={e => setPhone(e.target.value)} style={inp} placeholder="+260 97 000 0000" /></div>
                      <div><label style={lbl}>Staff No</label><input value={profile?.staff_no || ''} disabled style={{ ...inp, background: '#f8fafc', color: '#94a3b8', cursor: 'not-allowed' }} /></div>
                      <button onClick={saveProfile} disabled={saving} style={{ padding: '10px 24px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', alignSelf: 'flex-start' }}>
                        {saving ? 'Saving...' : '💾 Save Changes'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#92400e' }}>⚠️ Minimum 6 characters.</div>
                      <div><label style={lbl}>Current Password</label><input type="password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} style={inp} placeholder="••••••••" /></div>
                      <div><label style={lbl}>New Password</label><input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} style={inp} placeholder="••••••••" /></div>
                      <div>
                        <label style={lbl}>Confirm New Password</label>
                        <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} style={inp} placeholder="••••••••" />
                        {newPw && confirmPw && newPw !== confirmPw && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#dc2626' }}>Passwords do not match</p>}
                      </div>
                      <button onClick={changePassword} disabled={saving} style={{ padding: '10px 24px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#dc2626,#b91c1c)', color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', alignSelf: 'flex-start' }}>
                        {saving ? 'Changing...' : '🔒 Change Password'}
                      </button>
                    </div>
                  )}
                </div>
              </div>


              {/* Role-specific right panel */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                {/* Account Info Card */}
                <div style={{ background: 'white', borderRadius: 14, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                  <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1e293b' }}>📋 Account Info</h3>
                  {[
                    { label: 'Role', value: <span style={{ background: rc.bg, color: rc.color, padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{rc.icon} {rc.label}</span> },
                    { label: 'Department', value: profile?.department_name || '—' },
                    { label: 'Campus', value: profile?.department_campus || '—' },
                    { label: 'Staff No', value: profile?.staff_no },
                    { label: 'Phone', value: profile?.phone || '—' },
                    { label: 'Account Status', value: <span style={{ background: profile?.status === 'active' ? '#dcfce7' : '#fee2e2', color: profile?.status === 'active' ? '#16a34a' : '#dc2626', padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>{profile?.status}</span> },
                  ].map(item => (
                    <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                      <span style={{ color: '#64748b' }}>{item.label}</span>
                      <span style={{ color: '#1e293b', fontWeight: 500 }}>{item.value}</span>
                    </div>
                  ))}
                </div>

                {/* Role-specific Quick Links */}
                <div style={{ background: 'white', borderRadius: 14, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                  <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1e293b' }}>⚡ Quick Actions</h3>
                  {profile?.role === 'staff' && [
                    { icon: '📝', label: 'Submit Weekly Report', path: '/report/new', color: '#eff6ff', text: '#1d4ed8' },
                    { icon: '📁', label: 'View My Reports', path: '/reports', color: '#f0fdf4', text: '#16a34a' },
                    { icon: '📈', label: 'My KPI Scores', path: '/kpi', color: '#fdf4ff', text: '#9333ea' },
                    { icon: '⏰', label: 'Submission Deadline', path: '/deadlines', color: '#fffbeb', text: '#d97706' },
                  ].map(a => (
                    <div key={a.label} onClick={() => navigate(a.path)}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 9, cursor: 'pointer', marginBottom: 8, background: a.color }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '0.8'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                      <span style={{ fontSize: 18 }}>{a.icon}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: a.text }}>{a.label}</span>
                    </div>
                  ))}
                  {profile?.role === 'hod' && [
                    { icon: '✅', label: 'Review Pending Approvals', path: '/approvals', color: '#fef9c3', text: '#a16207' },
                    { icon: '📋', label: 'Monthly Reports', path: '/monthly', color: '#eff6ff', text: '#1d4ed8' },
                    { icon: '📈', label: 'KPI Dashboard', path: '/kpi', color: '#f0fdf4', text: '#16a34a' },
                    { icon: '⏰', label: 'Deadline Settings', path: '/deadlines', color: '#fff7ed', text: '#c2410c' },
                  ].map(a => (
                    <div key={a.label} onClick={() => navigate(a.path)}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 9, cursor: 'pointer', marginBottom: 8, background: a.color }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '0.8'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                      <span style={{ fontSize: 18 }}>{a.icon}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: a.text }}>{a.label}</span>
                    </div>
                  ))}
                  {(profile?.role === 'hr' || profile?.role === 'admin') && [
                    { icon: '📊', label: 'HR Dashboard', path: '/hr', color: '#eff6ff', text: '#1d4ed8' },
                    { icon: '👥', label: 'User Management', path: '/users', color: '#f5f3ff', text: '#7c3aed' },
                    { icon: '🔍', label: 'Audit Trail', path: '/audit', color: '#f8fafc', text: '#475569' },
                    { icon: '📧', label: 'Email Settings', path: '/email-settings', color: '#fef9c3', text: '#a16207' },
                    { icon: '📋', label: 'Report Templates', path: '/templates', color: '#f0fdf4', text: '#16a34a' },
                  ].map(a => (
                    <div key={a.label} onClick={() => navigate(a.path)}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 9, cursor: 'pointer', marginBottom: 8, background: a.color }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '0.8'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                      <span style={{ fontSize: 18 }}>{a.icon}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: a.text }}>{a.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
