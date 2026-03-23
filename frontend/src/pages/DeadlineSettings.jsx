import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const HOURS = Array.from({ length: 24 }, (_, i) => i)

export default function DeadlineSettings() {
  const [config, setConfig] = useState(null)
  const [compliance, setCompliance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { marginLeft, padding, isMobile } = useLayout()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const canEdit = user.role === 'hr' || user.role === 'admin'

  useEffect(() => {
    Promise.all([
      api.get('/deadlines/config'),
      api.get('/deadlines/staff-compliance')
    ]).then(([cfgRes, compRes]) => {
      setConfig(cfgRes.data)
      setCompliance(compRes.data)
    }).catch(() => navigate('/hr'))
    .finally(() => setLoading(false))
  }, [])

  async function saveConfig() {
    setSaving(true); setError(''); setSuccess('')
    try {
      await api.patch('/deadlines/config', {
        submission_day: config.submission_day,
        submission_hour: config.submission_hour,
        approval_day: config.approval_day,
        approval_hour: config.approval_hour
      })
      setSuccess('Deadline settings saved successfully!')
      const res = await api.get('/deadlines/config')
      setConfig(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save')
    } finally { setSaving(false) }
  }

  const statusColor = {
    approved: { bg: '#dcfce7', color: '#16a34a', label: 'Approved' },
    submitted: { bg: '#fef9c3', color: '#a16207', label: 'Submitted' },
    draft: { bg: '#ffedd5', color: '#c2410c', label: 'Draft' },
    missing: { bg: '#fee2e2', color: '#dc2626', label: 'Missing' },
    changes_requested: { bg: '#ffedd5', color: '#c2410c', label: 'Changes' },
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>

        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>Deadline Management</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Configure submission deadlines and track weekly compliance</p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: 80 }}>Loading...</div>
        ) : (
          <>
            {/* ── Config Card ── */}
            <div style={{ background: 'white', borderRadius: 14, padding: 28, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>⏰ Deadline Configuration</h2>
                {!canEdit && (
                  <span style={{ background: '#f1f5f9', color: '#64748b', padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                    View Only
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 24, marginBottom: 20 }}>
                {/* Submission deadline */}
                <div style={{ background: '#f8fafc', borderRadius: 12, padding: 18 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 14 }}>📝 Staff Submission Deadline</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5 }}>DAY</label>
                      <select
                        disabled={!canEdit}
                        value={config?.submission_day ?? 4}
                        onChange={e => setConfig({ ...config, submission_day: parseInt(e.target.value) })}
                        style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, outline: 'none', background: canEdit ? 'white' : '#f8fafc' }}>
                        {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5 }}>TIME</label>
                      <select
                        disabled={!canEdit}
                        value={config?.submission_hour ?? 17}
                        onChange={e => setConfig({ ...config, submission_hour: parseInt(e.target.value) })}
                        style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, outline: 'none', background: canEdit ? 'white' : '#f8fafc' }}>
                        {HOURS.map(h => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
                      </select>
                    </div>
                  </div>
                  <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
                    Current: <strong>{DAYS[config?.submission_day ?? 4]} at {String(config?.submission_hour ?? 17).padStart(2, '0')}:00</strong>
                  </div>
                </div>

                {/* Approval deadline */}
                <div style={{ background: '#f8fafc', borderRadius: 12, padding: 18 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 14 }}>✅ HOD Approval Deadline</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5 }}>DAY</label>
                      <select
                        disabled={!canEdit}
                        value={config?.approval_day ?? 0}
                        onChange={e => setConfig({ ...config, approval_day: parseInt(e.target.value) })}
                        style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, outline: 'none', background: canEdit ? 'white' : '#f8fafc' }}>
                        {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5 }}>TIME</label>
                      <select
                        disabled={!canEdit}
                        value={config?.approval_hour ?? 17}
                        onChange={e => setConfig({ ...config, approval_hour: parseInt(e.target.value) })}
                        style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, outline: 'none', background: canEdit ? 'white' : '#f8fafc' }}>
                        {HOURS.map(h => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
                      </select>
                    </div>
                  </div>
                  <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
                    Current: <strong>{DAYS[config?.approval_day ?? 0]} at {String(config?.approval_hour ?? 17).padStart(2, '0')}:00</strong>
                  </div>
                </div>
              </div>

              {/* Countdown display */}
              <div style={{ background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', borderRadius: 12, padding: '16px 20px', color: 'white', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ fontSize: 28 }}>⏱️</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Next submission deadline</div>
                  <div style={{ fontSize: 13, opacity: 0.85, marginTop: 2 }}>
                    {config?.deadline_label} &nbsp;•&nbsp;
                    {config?.hours_left}h {config?.minutes_left}m remaining ({config?.days_left} day{config?.days_left !== 1 ? 's' : ''})
                  </div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                  {[
                    { val: config?.days_left, label: 'days' },
                    { val: (config?.hours_left ?? 0) % 24, label: 'hrs' },
                    { val: config?.minutes_left, label: 'min' },
                  ].map(p => (
                    <div key={p.label} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 14px', textAlign: 'center', minWidth: 52 }}>
                      <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1 }}>{p.val}</div>
                      <div style={{ fontSize: 9, opacity: 0.7, textTransform: 'uppercase', marginTop: 2 }}>{p.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {success && <div style={{ background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', marginBottom: 12, color: '#16a34a', fontSize: 13 }}>✅ {success}</div>}
              {error && <div style={{ background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 12, color: '#dc2626', fontSize: 13 }}>⚠️ {error}</div>}

              {canEdit && (
                <button onClick={saveConfig} disabled={saving} style={{
                  padding: '10px 24px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
                  color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer'
                }}>
                  {saving ? 'Saving...' : '💾 Save Deadline Settings'}
                </button>
              )}
            </div>

            {/* ── Current Week Compliance ── */}
            {compliance && (
              <div style={{ background: 'white', borderRadius: 14, padding: 28, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📊 This Week's Compliance</h2>
                    <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 12 }}>
                      Week: {compliance.week_start} → {compliance.week_end}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    {[
                      { label: 'Submitted', value: compliance.submitted, color: '#16a34a', bg: '#dcfce7' },
                      { label: 'Missing', value: compliance.missing, color: '#dc2626', bg: '#fee2e2' },
                      { label: 'Compliance', value: `${compliance.compliance_rate}%`, color: '#1e3a5f', bg: '#eff6ff' },
                    ].map(s => (
                      <div key={s.label} style={{ background: s.bg, borderRadius: 10, padding: '10px 16px', textAlign: 'center', minWidth: 80 }}>
                        <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
                        <div style={{ fontSize: 11, color: s.color, opacity: 0.8 }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Compliance bar */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: '#64748b' }}>
                    <span>Weekly submission rate</span>
                    <span style={{ fontWeight: 700 }}>{compliance.compliance_rate}%</span>
                  </div>
                  <div style={{ background: '#f1f5f9', borderRadius: 99, height: 10, overflow: 'hidden' }}>
                    <div style={{
                      width: `${compliance.compliance_rate}%`, height: '100%', borderRadius: 99,
                      background: compliance.compliance_rate >= 80 ? '#16a34a' : compliance.compliance_rate >= 50 ? '#d97706' : '#dc2626',
                      transition: 'width 0.8s ease'
                    }} />
                  </div>
                </div>

                {/* Staff list */}
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      {['Staff Member', 'Staff No', 'This Week\'s Status', 'Action'].map(h => (
                        <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {compliance.staff.map(s => {
                      const sc = statusColor[s.report_status] || statusColor.missing
                      return (
                        <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 32, height: 32,
                                background: s.submitted ? 'linear-gradient(135deg,#16a34a,#22c55e)' : 'linear-gradient(135deg,#dc2626,#ef4444)',
                                borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: 'white', fontWeight: 700, fontSize: 11, flexShrink: 0
                              }}>{s.name?.split(' ').map(n => n[0]).join('')}</div>
                              <span style={{ fontWeight: 600, color: '#1e293b' }}>{s.name}</span>
                              {s.overdue && (
                                <span style={{ background: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700 }}>OVERDUE</span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '12px 14px', color: '#64748b' }}>{s.staff_no}</td>
                          <td style={{ padding: '12px 14px' }}>
                            <span style={{ background: sc.bg, color: sc.color, padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                              {sc.label}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px' }}>
                            {s.report_id && (
                              <button onClick={() => navigate(`/reports/${s.report_id}`)} style={{
                                padding: '4px 12px', background: '#eff6ff', color: '#1d4ed8',
                                border: 'none', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer'
                              }}>View →</button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
