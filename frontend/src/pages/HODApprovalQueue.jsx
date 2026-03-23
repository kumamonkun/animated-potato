import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

export default function HODApprovalQueue() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState({})
  const [bulkComment, setBulkComment] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [showBulkBar, setShowBulkBar] = useState(false)
  const [filterDept, setFilterDept] = useState('all')
  const [departments, setDepartments] = useState([])
  const [toast, setToast] = useState(null)
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { marginLeft, padding, isMobile } = useLayout()

  useEffect(() => {
    fetchReports()
    api.get('/admin/departments').then(res => setDepartments(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setShowBulkBar(selected.size > 0)
  }, [selected])

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  async function fetchReports() {
    setLoading(true)
    try {
      const res = await api.get('/approvals/pending')
      setReports(res.data)
      setSelected(new Set())
    } catch {}
    finally { setLoading(false) }
  }

  async function handleAction(reportId, action) {
    setActionLoading(reportId + action)
    try {
      await api.post(`/approvals/${reportId}/action`, { action, comment: comment[reportId] || '' })
      setReports(r => r.filter(x => x.id !== reportId))
      setSelected(s => { const n = new Set(s); n.delete(reportId); return n })
      setExpanded(null)
      showToast(`Report ${action} successfully`)
    } catch (err) {
      showToast(err.response?.data?.detail || 'Action failed', 'error')
    } finally { setActionLoading(null) }
  }

  async function handleBulkAction(action) {
    if (selected.size === 0) return
    setActionLoading('bulk')
    try {
      const res = await api.post('/approvals/bulk-action', {
        report_ids: [...selected],
        action,
        comment: bulkComment
      })
      showToast(res.data.message)
      setBulkComment('')
      await fetchReports()
    } catch (err) {
      showToast(err.response?.data?.detail || 'Bulk action failed', 'error')
    } finally { setActionLoading(null) }
  }

  function toggleSelect(id) {
    setSelected(s => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }

  function toggleAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(filtered.map(r => r.id)))
    }
  }

  const filtered = reports.filter(r => filterDept === 'all' || r.department_id === filterDept)

  const actionBtn = (label, action, color, reportId) => (
    <button
      onClick={() => handleAction(reportId, action)}
      disabled={!!actionLoading}
      style={{ padding: '8px 16px', background: color, color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: actionLoading ? 'not-allowed' : 'pointer', opacity: actionLoading ? 0.6 : 1 }}>
      {label}
    </button>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 999,
          background: toast.type === 'error' ? '#dc2626' : '#16a34a',
          color: 'white', padding: '12px 20px', borderRadius: 10,
          fontSize: 13, fontWeight: 600, boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
          animation: 'fadeIn 0.2s ease'
        }}>{toast.type === 'error' ? '⚠️' : '✅'} {toast.msg}</div>
      )}

      {/* Bulk Action Bar */}
      {showBulkBar && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: '#1e3a5f', color: 'white', borderRadius: 14, padding: '14px 24px',
          display: 'flex', alignItems: 'center', gap: 12, zIndex: 50,
          boxShadow: '0 8px 32px rgba(0,0,0,0.25)', minWidth: 520
        }}>
          <span style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>
            {selected.size} selected
          </span>
          <input
            value={bulkComment}
            onChange={e => setBulkComment(e.target.value)}
            placeholder="Add comment (optional)..."
            style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: 'none', fontSize: 13, outline: 'none', color: '#1e293b' }}
          />
          <button onClick={() => handleBulkAction('approved')} disabled={actionLoading === 'bulk'}
            style={{ padding: '8px 16px', background: '#16a34a', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            ✓ Approve All
          </button>
          <button onClick={() => handleBulkAction('rejected')} disabled={actionLoading === 'bulk'}
            style={{ padding: '8px 16px', background: '#dc2626', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            ✕ Reject All
          </button>
          <button onClick={() => handleBulkAction('changes_requested')} disabled={actionLoading === 'bulk'}
            style={{ padding: '8px 16px', background: '#d97706', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            ↩ Request Changes
          </button>
          <button onClick={() => setSelected(new Set())}
            style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.15)', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
            ✕
          </button>
        </div>
      )}

      <div style={{ marginLeft, flex: 1, padding }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>Approval Queue</h1>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Review and action pending staff reports</p>
          </div>
          {/* Department Filter */}
          {(user.role === 'hr' || user.role === 'admin') && departments.length > 0 && (
            <select value={filterDept} onChange={e => setFilterDept(e.target.value)} style={{
              padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 9,
              fontSize: 13, outline: 'none', background: 'white', color: '#1e293b'
            }}>
              <option value="all">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          )}
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 20 }}>
          {[
            { label: 'Pending Review', value: filtered.length, color: '#fef9c3', text: '#a16207', icon: '⏳' },
            { label: 'Selected', value: selected.size, color: '#eff6ff', text: '#1d4ed8', icon: '☑️' },
          ].map(s => (
            <div key={s.label} style={{ background: s.color, borderRadius: 12, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12, minWidth: 160 }}>
              <span style={{ fontSize: 22 }}>{s.icon}</span>
              <div>
                <div style={{ fontSize: 24, fontWeight: 800, color: s.text }}>{s.value}</div>
                <div style={{ fontSize: 11, color: s.text, opacity: 0.8 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1e293b' }}>Pending Reports</h2>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {filtered.length > 0 && (
                <button onClick={toggleAll} style={{
                  padding: '6px 14px', background: '#f1f5f9', color: '#475569',
                  border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer'
                }}>
                  {selected.size === filtered.length ? 'Deselect All' : 'Select All'}
                </button>
              )}
              <span style={{
                background: filtered.length > 0 ? '#fef9c3' : '#f0fdf4',
                color: filtered.length > 0 ? '#a16207' : '#16a34a',
                padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600
              }}>{filtered.length} pending</span>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 48 }}>Loading...</div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 0', color: '#94a3b8' }}>
              <div style={{ fontSize: 52, marginBottom: 12 }}>🎉</div>
              <div style={{ fontWeight: 700, fontSize: 16, color: '#64748b', marginBottom: 4 }}>All caught up!</div>
              <div style={{ fontSize: 13 }}>No reports pending your approval</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map(report => (
                <div key={report.id} style={{
                  border: selected.has(report.id) ? '2px solid #2d6a9f' : '1.5px solid #e2e8f0',
                  borderRadius: 12, overflow: 'hidden',
                  background: selected.has(report.id) ? '#f8fbff' : 'white'
                }}>
                  {/* Header row */}
                  <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', background: '#f8fafc', gap: 12 }}>
                    {/* Checkbox */}
                    <input type="checkbox" checked={selected.has(report.id)}
                      onChange={() => toggleSelect(report.id)}
                      style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#1e3a5f' }} />

                    {/* Staff avatar */}
                    <div style={{
                      width: 36, height: 36, background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
                      borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontWeight: 700, fontSize: 12, flexShrink: 0
                    }}>{report.staff_name?.split(' ').map(n => n[0]).join('').toUpperCase()}</div>

                    {/* Info */}
                    <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => setExpanded(expanded === report.id ? null : report.id)}>
                      <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 14 }}>
                        {report.staff_name}
                        <span style={{ color: '#94a3b8', fontWeight: 400, fontSize: 12, marginLeft: 8 }}>({report.staff_no})</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 1 }}>
                        {report.week_start} → {report.week_end} &nbsp;•&nbsp; {report.total_hours}h &nbsp;•&nbsp;
                        Submitted {report.submitted_at ? new Date(report.submitted_at).toLocaleDateString() : 'N/A'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ background: '#fef9c3', color: '#a16207', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                        Awaiting Review
                      </span>
                      <span onClick={() => setExpanded(expanded === report.id ? null : report.id)}
                        style={{ color: '#94a3b8', fontSize: 14, cursor: 'pointer', padding: '4px 6px' }}>
                        {expanded === report.id ? '▲' : '▼'}
                      </span>
                    </div>
                  </div>

                  {/* Expanded content */}
                  {expanded === report.id && (
                    <div style={{ padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
                      {report.achievements && (
                        <div style={{ marginBottom: 10 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>✅ Achievements</div>
                          <div style={{ fontSize: 13, color: '#374151', background: '#f8fafc', padding: '8px 12px', borderRadius: 7 }}>{report.achievements}</div>
                        </div>
                      )}
                      {report.challenges && (
                        <div style={{ marginBottom: 10 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>⚠️ Challenges</div>
                          <div style={{ fontSize: 13, color: '#374151', background: '#f8fafc', padding: '8px 12px', borderRadius: 7 }}>{report.challenges}</div>
                        </div>
                      )}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>💬 Comment (optional)</div>
                        <input type="text" placeholder="Add feedback..."
                          value={comment[report.id] || ''}
                          onChange={e => setComment({ ...comment, [report.id]: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {actionBtn('✓ Approve', 'approved', '#16a34a', report.id)}
                        {actionBtn('✕ Reject', 'rejected', '#dc2626', report.id)}
                        {actionBtn('↩ Request Changes', 'changes_requested', '#d97706', report.id)}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
