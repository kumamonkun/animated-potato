import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

const CATEGORIES = ['Teaching', 'Administration', 'Research', 'Community Service', 'Other']
const ROLES = ['staff', 'hod', 'hr']

const gradeColors = {
  A: { background: '#dcfce7', color: '#16a34a' },
  B: { background: '#eff6ff', color: '#1d4ed8' },
  C: { background: '#fef9c3', color: '#a16207' },
  D: { background: '#ffedd5', color: '#c2410c' },
  F: { background: '#fee2e2', color: '#dc2626' },
}

export default function KPIDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [templates, setTemplates] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [newTemplate, setNewTemplate] = useState({ role: 'staff', metrics: [{ metric_name: '', category: 'Teaching', weight: 1, target_value: 40, unit: 'hours' }] })
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { marginLeft, padding, isMobile } = useLayout()
  const isAdmin = user.role === 'hr' || user.role === 'admin'

  useEffect(() => {
    api.get('/kpi/dashboard').then(res => setData(res.data)).catch(() => {}).finally(() => setLoading(false))
    if (isAdmin) api.get('/kpi/templates').then(res => setTemplates(res.data)).catch(() => {})
  }, [])

  function addMetric() {
    setNewTemplate({ ...newTemplate, metrics: [...newTemplate.metrics, { metric_name: '', category: 'Teaching', weight: 1, target_value: 40, unit: 'hours' }] })
  }

  function updateMetric(i, field, value) {
    const m = [...newTemplate.metrics]; m[i][field] = value
    setNewTemplate({ ...newTemplate, metrics: m })
  }

  function removeMetric(i) {
    setNewTemplate({ ...newTemplate, metrics: newTemplate.metrics.filter((_, idx) => idx !== i) })
  }

  async function saveTemplate() {
    setSaving(true)
    try {
      await api.post('/kpi/templates', {
        role: newTemplate.role,
        metrics: newTemplate.metrics.map(m => ({ ...m, weight: parseFloat(m.weight), target_value: parseFloat(m.target_value) }))
      })
      const res = await api.get('/kpi/templates')
      setTemplates(res.data)
      setShowForm(false)
      setNewTemplate({ role: 'staff', metrics: [{ metric_name: '', category: 'Teaching', weight: 1, target_value: 40, unit: 'hours' }] })
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to save template')
    } finally { setSaving(false) }
  }

  async function deleteTemplate(id) {
    if (!confirm('Delete this template?')) return
    await api.delete(`/kpi/templates/${id}`)
    setTemplates(templates.filter(t => t.id !== id))
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>KPI Dashboard</h1>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>
              {data?.month ? `Performance scores for ${data.month}` : 'Current month performance'}
            </p>
          </div>
          {isAdmin && (
            <button onClick={() => setShowForm(!showForm)} style={{
              padding: '10px 20px', background: showForm ? '#f1f5f9' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: showForm ? '#475569' : 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer'
            }}>{showForm ? 'Cancel' : '+ New KPI Template'}</button>
          )}
        </div>

        {/* Template Form */}
        {showForm && (
          <div style={{ background: 'white', borderRadius: 14, padding: 24, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>Create KPI Template</h2>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5 }}>FOR ROLE</label>
              <select value={newTemplate.role} onChange={e => setNewTemplate({ ...newTemplate, role: e.target.value })} style={{
                padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white'
              }}>
                {ROLES.map(r => <option key={r} value={r}>{r.toUpperCase()}</option>)}
              </select>
            </div>
            <h3 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: '#374151' }}>Metrics</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Metric Name', 'Category', 'Target (hrs)', 'Weight', ''].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {newTemplate.metrics.map((m, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 6 }}>
                      <input value={m.metric_name} onChange={e => updateMetric(i, 'metric_name', e.target.value)}
                        placeholder="e.g. Teaching Hours" style={{ width: '100%', padding: '7px 10px', border: '1.5px solid #e2e8f0', borderRadius: 7, fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                    </td>
                    <td style={{ padding: 6 }}>
                      <select value={m.category} onChange={e => updateMetric(i, 'category', e.target.value)} style={{ padding: '7px 10px', border: '1.5px solid #e2e8f0', borderRadius: 7, fontSize: 13, outline: 'none', background: 'white' }}>
                        {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: 6 }}>
                      <input type="number" value={m.target_value} onChange={e => updateMetric(i, 'target_value', e.target.value)}
                        style={{ width: 80, padding: '7px 10px', border: '1.5px solid #e2e8f0', borderRadius: 7, fontSize: 13, outline: 'none' }} />
                    </td>
                    <td style={{ padding: 6 }}>
                      <input type="number" value={m.weight} onChange={e => updateMetric(i, 'weight', e.target.value)}
                        style={{ width: 60, padding: '7px 10px', border: '1.5px solid #e2e8f0', borderRadius: 7, fontSize: 13, outline: 'none' }} min="0.1" step="0.1" />
                    </td>
                    <td style={{ padding: 6 }}>
                      {newTemplate.metrics.length > 1 && (
                        <button onClick={() => removeMetric(i)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 6, width: 26, height: 26, cursor: 'pointer' }}>✕</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={addMetric} style={{ padding: '7px 16px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>+ Add Metric</button>
              <button onClick={saveTemplate} disabled={saving} style={{ padding: '7px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Saving...' : 'Save Template'}
              </button>
            </div>
          </div>
        )}

        {/* Existing Templates */}
        {isAdmin && templates.length > 0 && (
          <div style={{ background: 'white', borderRadius: 14, padding: 24, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📋 Active KPI Templates</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {templates.map(t => (
                <div key={t.id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontWeight: 700, color: '#1e293b', fontSize: 14 }}>{t.role.toUpperCase()} Template</span>
                    <button onClick={() => deleteTemplate(t.id)} style={{ padding: '4px 10px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Delete</button>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {t.metrics.map((m, i) => (
                      <div key={i} style={{ background: '#f8fafc', borderRadius: 8, padding: '6px 12px', fontSize: 12 }}>
                        <span style={{ fontWeight: 600, color: '#1e293b' }}>{m.metric_name}</span>
                        <span style={{ color: '#64748b' }}> — {m.target_value}h target • weight {m.weight}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scores */}
        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: 60 }}>Loading scores...</div>
        ) : !data?.staff_scores?.length ? (
          <div style={{ background: 'white', borderRadius: 14, padding: 40, textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
            <div style={{ fontWeight: 700, color: '#64748b', fontSize: 16, marginBottom: 6 }}>No KPI data yet</div>
            <div style={{ color: '#94a3b8', fontSize: 13 }}>{isAdmin ? 'Create a KPI template above to start tracking scores' : 'KPI scores will appear once templates are configured by HR'}</div>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: 16, marginBottom: 20 }}>
              {[
                { label: 'Average Score', value: `${data.average_score}%`, color: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', icon: '📊' },
                { label: 'Staff Tracked', value: data.staff_scores.length, color: 'linear-gradient(135deg,#7c3aed,#a855f7)', icon: '👥' },
                { label: 'Top Performer', value: data.staff_scores[0]?.name?.split(' ')[0] || '—', color: 'linear-gradient(135deg,#16a34a,#22c55e)', icon: '🏆' },
              ].map(s => (
                <div key={s.label} style={{ background: s.color, borderRadius: 14, padding: '18px 22px', color: 'white' }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
                  <div style={{ fontSize: 26, fontWeight: 800 }}>{s.value}</div>
                  <div style={{ fontSize: 11, opacity: 0.8, marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Leaderboard */}
            <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
              <h2 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>🏆 Staff KPI Scores — {data.month}</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.staff_scores.map((s, i) => (
                  <div key={s.user_id} style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
                    background: i === 0 ? 'linear-gradient(135deg,#fefce8,#fef9c3)' : '#f8fafc',
                    borderRadius: 10, border: i === 0 ? '1.5px solid #fde68a' : '1px solid #f1f5f9'
                  }}>
                    <div style={{ width: 28, textAlign: 'center', fontWeight: 800, color: i === 0 ? '#d97706' : '#94a3b8', fontSize: 14 }}>
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                    </div>
                    <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                      {s.name?.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>{s.name}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{s.staff_no} • {s.reports} reports</div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ background: '#f1f5f9', borderRadius: 99, height: 8, overflow: 'hidden' }}>
                        <div style={{
                          width: `${s.score}%`, height: '100%', borderRadius: 99,
                          background: s.score >= 90 ? '#16a34a' : s.score >= 75 ? '#2563eb' : s.score >= 60 ? '#d97706' : '#dc2626',
                          transition: 'width 0.6s ease'
                        }} />
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, color: '#1e293b', fontSize: 16, minWidth: 48, textAlign: 'right' }}>{s.score}%</div>
                    <span style={{ ...(gradeColors[s.grade] || {}), padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700, minWidth: 28, textAlign: 'center' }}>{s.grade}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
