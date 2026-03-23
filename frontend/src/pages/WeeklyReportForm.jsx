import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

const DEFAULT_CATEGORIES = ['Teaching', 'Administration', 'Research', 'Community Service', 'Other']

const inp = {
  width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0',
  borderRadius: 9, fontSize: 14, outline: 'none', boxSizing: 'border-box',
  background: 'white', color: '#1e293b', fontFamily: 'inherit'
}

export default function WeeklyReportForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { marginLeft, padding, isMobile } = useLayout()

  const [template, setTemplate] = useState(null)
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES)
  const [weekStart, setWeekStart] = useState('')
  const [weekEnd, setWeekEnd] = useState('')
  const [challenges, setChallenges] = useState('')
  const [achievements, setAchievements] = useState('')
  const [nextWeekPlan, setNextWeekPlan] = useState('')
  const [items, setItems] = useState([{ category: 'Teaching', activity_title: '', description: '', hours: '', quantity: 1 }])
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(isEdit)
  const [draftSaved, setDraftSaved] = useState(null) // ISO timestamp
  const [showRestoreBanner, setShowRestoreBanner] = useState(false)

  const DRAFT_KEY = `tcrs_draft_${user.id}_${weekStart || 'new'}`

  useEffect(() => {
    if (!isEdit) {
      // Load role-based template for new reports
      api.get('/templates/my-template').then(res => {
        const t = res.data
        setTemplate(t)
        setCategories(t.categories?.length ? t.categories : DEFAULT_CATEGORIES)
        if (t.default_items?.length) {
          setItems(t.default_items.map(i => ({
            category: i.category,
            activity_title: i.activity_title,
            description: '',
            hours: i.hours || '',
            quantity: i.quantity || 1
          })))
        }
      }).catch(() => {})
      return
    }
    api.get(`/reports/${id}/detail`).then(res => {
      const r = res.data
      setWeekStart(r.week_start)
      setWeekEnd(r.week_end)
      setChallenges(r.challenges || '')
      setAchievements(r.achievements || '')
      setNextWeekPlan(r.next_week_plan || '')
      setItems(r.items?.length ? r.items.map(i => ({
        category: i.category, activity_title: i.activity_title,
        description: i.description || '', hours: i.hours, quantity: i.quantity
      })) : [{ category: 'Teaching', activity_title: '', description: '', hours: '', quantity: 1 }])
    }).catch(() => navigate('/reports'))
    .finally(() => setFetching(false))
  }, [id])

  // ── Auto-save draft every 30s ──
  useEffect(() => {
    if (isEdit || fetching) return
    const timer = setInterval(() => {
      const draft = { weekStart, weekEnd, achievements, challenges, nextWeekPlan, items, savedAt: new Date().toISOString() }
      localStorage.setItem(`tcrs_draft_${user.id}`, JSON.stringify(draft))
      setDraftSaved(draft.savedAt)
    }, 30000)
    return () => clearInterval(timer)
  }, [weekStart, weekEnd, achievements, challenges, nextWeekPlan, items, isEdit, fetching])

  // ── Check for saved draft on mount (new reports only) ──
  useEffect(() => {
    if (isEdit) return
    const raw = localStorage.getItem(`tcrs_draft_${user.id}`)
    if (raw) {
      try {
        const draft = JSON.parse(raw)
        if (draft.items?.length > 0 || draft.weekStart) setShowRestoreBanner(draft.savedAt)
      } catch {}
    }
  }, [])

  function restoreDraft() {
    const raw = localStorage.getItem(`tcrs_draft_${user.id}`)
    if (!raw) return
    try {
      const d = JSON.parse(raw)
      if (d.weekStart) setWeekStart(d.weekStart)
      if (d.weekEnd) setWeekEnd(d.weekEnd)
      if (d.achievements) setAchievements(d.achievements)
      if (d.challenges) setChallenges(d.challenges)
      if (d.nextWeekPlan) setNextWeekPlan(d.nextWeekPlan)
      if (d.items?.length) setItems(d.items)
    } catch {}
    setShowRestoreBanner(false)
  }

  function clearDraft() {
    localStorage.removeItem(`tcrs_draft_${user.id}`)
    setDraftSaved(null)
    setShowRestoreBanner(false)
  }

  function addRow() { setItems([...items, { category: 'Teaching', activity_title: '', description: '', hours: '', quantity: 1 }]) }
  function updateItem(i, field, value) { const u = [...items]; u[i][field] = value; setItems(u) }
  function removeRow(i) { setItems(items.filter((_, idx) => idx !== i)) }

  function validate(forSubmit = false) {
    const errs = {}
    if (!weekStart) errs.weekStart = 'Week start date is required'
    if (!weekEnd) errs.weekEnd = 'Week end date is required'
    if (weekStart && weekEnd && weekEnd <= weekStart) errs.weekEnd = 'Week end must be after week start'
    if (items.length === 0) errs.items = 'At least one activity is required'
    items.forEach((item, i) => {
      if (!item.activity_title?.trim()) errs[`item_${i}_title`] = 'Activity title required'
      const h = parseFloat(item.hours)
      if (!item.hours || isNaN(h) || h <= 0) errs[`item_${i}_hours`] = 'Hours must be > 0'
      if (h > 24) errs[`item_${i}_hours`] = 'Max 24h per activity'
    })
    if (forSubmit && !achievements.trim()) errs.achievements = 'Achievements required for submission'
    if (forSubmit && !challenges.trim()) errs.challenges = 'Challenges required for submission'
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(action) {
    if (!validate(action === 'submit')) return
    setLoading(true); setError('')
    const payload = {
      week_start: weekStart, week_end: weekEnd,
      challenges, achievements, next_week_plan: nextWeekPlan,
      items: items.map(i => ({ ...i, hours: parseFloat(i.hours) || 0, quantity: parseInt(i.quantity) || 1 }))
    }
    try {
      let reportId = id
      if (isEdit) {
        await api.put(`/reports/${id}`, payload)
      } else {
        const res = await api.post('/reports/', payload)
        reportId = res.data.id
      }
      if (action === 'submit') await api.patch(`/reports/${reportId}/submit`)
      clearDraft()
      navigate('/reports')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save report')
    } finally { setLoading(false) }
  }

  if (fetching) return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft: 240, flex: 1, padding: 32, textAlign: 'center', color: '#94a3b8' }}>Loading...</div>
    </div>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: 13, color: '#64748b' }}>
          <span onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>Dashboard</span>
          <span>›</span>
          <span onClick={() => navigate('/reports')} style={{ cursor: 'pointer' }}>My Reports</span>
          <span>›</span>
          <span style={{ color: '#1e293b', fontWeight: 600 }}>{isEdit ? 'Edit Report' : 'New Report'}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>
            {isEdit ? '✏️ Edit Weekly Report' : '📝 New Weekly Report'}
          </h1>
          {draftSaved && (
            <span style={{ fontSize: 11, color: '#16a34a', background: '#dcfce7', padding: '4px 10px', borderRadius: 20, fontWeight: 600 }}>
              ✓ Draft auto-saved {new Date(draftSaved).toLocaleTimeString()}
            </span>
          )}
        </div>

        {/* Restore draft banner */}
        {showRestoreBanner && (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 13, color: '#92400e' }}>
              📋 <strong>Unsaved draft found</strong> from {new Date(showRestoreBanner).toLocaleString()}. Restore it?
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={restoreDraft} style={{ padding: '6px 14px', background: '#d97706', color: 'white', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Restore Draft</button>
              <button onClick={clearDraft} style={{ padding: '6px 14px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: 7, fontSize: 12, cursor: 'pointer' }}>Discard</button>
            </div>
          </div>
        )}

        <div style={{ background: 'white', borderRadius: 14, padding: 28, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
          {/* Week Range */}
          <div style={{ marginBottom: 28 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: '#1e293b', paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              📅 Report Period
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Week Start</label>
                <input type="date" value={weekStart} onChange={e => { setWeekStart(e.target.value); setFieldErrors(p => ({...p, weekStart: null})) }} style={{ ...inp, borderColor: fieldErrors.weekStart ? '#ef4444' : '#e2e8f0' }} />
                {fieldErrors.weekStart && <p style={{ margin: '3px 0 0', fontSize: 11, color: '#ef4444' }}>{fieldErrors.weekStart}</p>}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Week End</label>
                <input type="date" value={weekEnd} onChange={e => { setWeekEnd(e.target.value); setFieldErrors(p => ({...p, weekEnd: null})) }} style={{ ...inp, borderColor: fieldErrors.weekEnd ? '#ef4444' : '#e2e8f0' }} />
                {fieldErrors.weekEnd && <p style={{ margin: '3px 0 0', fontSize: 11, color: '#ef4444' }}>{fieldErrors.weekEnd}</p>}
              </div>
            </div>
          </div>

          {/* Activities */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📌 Activities</h3>
                {template && !isEdit && (
                  <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                    📋 {template.name}
                  </span>
                )}
              </div>
              <button onClick={addRow} style={{
                padding: '6px 14px', background: '#eff6ff', color: '#1d4ed8',
                border: '1px solid #bfdbfe', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer'
              }}>+ Add Row</button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    {['Category', 'Activity Title', 'Hours', 'Qty', ''].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 8px 8px 12px' }}>
                        <select value={item.category} onChange={e => updateItem(i, 'category', e.target.value)}
                          style={{ ...inp, width: 150, padding: '8px 10px' }}>
                          {categories.map(c => <option key={c}>{c}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: 8 }}>
                        <input value={item.activity_title} onChange={e => { updateItem(i, 'activity_title', e.target.value); setFieldErrors(p => ({...p, [`item_${i}_title`]: null})) }}
                          style={{ ...inp, minWidth: 200, borderColor: fieldErrors[`item_${i}_title`] ? '#ef4444' : '#e2e8f0' }} placeholder="e.g. Lecture — ICT101" />
                        {fieldErrors[`item_${i}_title`] && <p style={{ margin: '2px 0 0', fontSize: 10, color: '#ef4444' }}>{fieldErrors[`item_${i}_title`]}</p>}
                      </td>
                      <td style={{ padding: 8 }}>
                        <input type="number" value={item.hours} onChange={e => { updateItem(i, 'hours', e.target.value); setFieldErrors(p => ({...p, [`item_${i}_hours`]: null})) }}
                          style={{ ...inp, width: 70, borderColor: fieldErrors[`item_${i}_hours`] ? '#ef4444' : '#e2e8f0' }} placeholder="0" min="0" step="0.5" />
                        {fieldErrors[`item_${i}_hours`] && <p style={{ margin: '2px 0 0', fontSize: 10, color: '#ef4444' }}>{fieldErrors[`item_${i}_hours`]}</p>}
                      </td>
                      <td style={{ padding: 8 }}>
                        <input type="number" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)}
                          style={{ ...inp, width: 60 }} min="1" />
                      </td>
                      <td style={{ padding: 8 }}>
                        {items.length > 1 && (
                          <button onClick={() => removeRow(i)} style={{
                            background: '#fee2e2', color: '#dc2626', border: 'none',
                            borderRadius: 6, width: 28, height: 28, cursor: 'pointer', fontSize: 14
                          }}>✕</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary */}
          <div style={{ marginBottom: 28 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#1e293b', paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
              📝 Summary
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>✅ Achievements</label>
                <textarea value={achievements} onChange={e => setAchievements(e.target.value)} rows={4}
                  style={{ ...inp, resize: 'vertical' }} placeholder="What did you accomplish this week?" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>⚠️ Challenges / Risks</label>
                <textarea value={challenges} onChange={e => setChallenges(e.target.value)} rows={4}
                  style={{ ...inp, resize: 'vertical' }} placeholder="Any challenges or blockers?" />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>🗓 Plan for Next Week</label>
              <textarea value={nextWeekPlan} onChange={e => setNextWeekPlan(e.target.value)} rows={3}
                style={{ ...inp, resize: 'vertical' }} placeholder="What are your priorities for next week?" />
            </div>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#dc2626', fontSize: 13 }}>
              ⚠️ {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
            <button onClick={() => handleSubmit('draft')} disabled={loading} style={{
              padding: '11px 24px', background: 'white', color: '#1e3a5f',
              border: '1.5px solid #1e3a5f', borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: 'pointer'
            }}>💾 Save Draft</button>
            <button onClick={() => handleSubmit('submit')} disabled={loading} style={{
              padding: '11px 24px', background: loading ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}>{loading ? 'Saving...' : '🚀 Submit Report'}</button>
            <button onClick={() => navigate('/reports')} style={{
              padding: '11px 20px', background: 'transparent', color: '#94a3b8',
              border: 'none', fontSize: 14, cursor: 'pointer'
            }}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  )
}
