import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import Pagination from '../components/Pagination'
import { useLayout } from '../hooks/useLayout'

const PAGE_SIZE = 20

const ACTION_GROUPS = {
  'All Actions': '',
  'Logins': 'LOGIN',
  'Reports': 'REPORT',
  'Approvals': 'APPROVE,REJECT,CHANGES',
  'Users': 'USER,REGISTER',
  'Exports': 'EXPORT',
  'Config': 'DEADLINE,EMAIL,TEMPLATE',
}

export default function AuditTrail() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { marginLeft, padding, isMobile } = useLayout()
  const [data, setData] = useState({ items: [], total: 0, total_pages: 1, stats: null })
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')
  const [actorFilter, setActorFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [activeGroup, setActiveGroup] = useState('All Actions')

  useEffect(() => {
    if (user.role !== 'hr' && user.role !== 'admin') navigate('/hr')
    api.get('/audit/summary').then(res => setSummary(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    fetchAudit()
  }, [page, actionFilter, actorFilter, dateFrom, dateTo])

  function fetchAudit() {
    setLoading(true)
    const params = new URLSearchParams({ page, page_size: PAGE_SIZE })
    if (actionFilter) params.append('action_filter', actionFilter)
    if (actorFilter) params.append('actor_filter', actorFilter)
    if (dateFrom) params.append('date_from', dateFrom)
    if (dateTo) params.append('date_to', dateTo)
    api.get(`/audit/?${params}`)
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  function handleGroupFilter(group, filter) {
    setActiveGroup(group)
    setActionFilter(filter)
    setPage(1)
  }

  function handlePageChange(pg) {
    setPage(pg)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function formatTime(iso) {
    if (!iso) return '—'
    const d = new Date(iso)
    return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  function timeAgo(iso) {
    if (!iso) return ''
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  const roleColors = {
    staff: { bg: '#eff6ff', color: '#1d4ed8' },
    hod: { bg: '#f0fdf4', color: '#16a34a' },
    hr: { bg: '#fdf4ff', color: '#9333ea' },
    admin: { bg: '#fff1f2', color: '#e11d48' },
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>Audit Trail</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Complete record of all system actions and events</p>
        </div>

        {/* Summary Stats */}
        {summary && (
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: isMobile ? 10 : 14, marginBottom: 20 }}>
            {[
              { label: 'Total Actions', value: summary.total_actions, color: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', icon: '📋' },
              { label: 'This Week', value: summary.this_week, color: 'linear-gradient(135deg,#7c3aed,#a855f7)', icon: '📅' },
              { label: 'Total Approvals', value: summary.total_approvals, color: 'linear-gradient(135deg,#16a34a,#22c55e)', icon: '✅' },
              { label: 'System Events', value: summary.total_audit_logs, color: 'linear-gradient(135deg,#d97706,#f59e0b)', icon: '⚙️' },
            ].map(s => (
              <div key={s.label} style={{ background: s.color, borderRadius: 12, padding: '16px 20px', color: 'white' }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
                <div style={{ fontSize: 26, fontWeight: 800 }}>{s.value}</div>
                <div style={{ fontSize: 11, opacity: 0.8 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Top Actions */}
        {data.stats?.top_actions?.length > 0 && (
          <div style={{ background: 'white', borderRadius: 14, padding: 20, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 12 }}>Top Actions This Period</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {data.stats.top_actions.map(([action, count]) => (
                <div key={action} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 14px', fontSize: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>{action.replace(/_/g, ' ')}</span>
                  <span style={{ background: '#1e3a5f', color: 'white', borderRadius: 99, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div style={{ background: 'white', borderRadius: 14, padding: 20, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
          {/* Group pills */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
            {Object.entries(ACTION_GROUPS).map(([label, filter]) => (
              <button key={label} onClick={() => handleGroupFilter(label, filter)} style={{
                padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                border: activeGroup === label ? 'none' : '1.5px solid #e2e8f0',
                background: activeGroup === label ? 'linear-gradient(135deg,#1e3a5f,#2d6a9f)' : 'white',
                color: activeGroup === label ? 'white' : '#475569'
              }}>{label}</button>
            ))}
          </div>

          {/* Search + Date filters */}
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : '1fr 1fr 1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>SEARCH ACTOR</label>
              <input value={actorFilter} onChange={e => { setActorFilter(e.target.value); setPage(1) }}
                placeholder="Search by name..." style={{
                  width: '100%', padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8,
                  fontSize: 13, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
                }} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>SEARCH ACTION</label>
              <input value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1) }}
                placeholder="e.g. APPROVE..." style={{
                  width: '100%', padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8,
                  fontSize: 13, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
                }} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>FROM DATE</label>
              <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} style={{
                width: '100%', padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8,
                fontSize: 13, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
              }} />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>TO DATE</label>
              <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} style={{
                width: '100%', padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8,
                fontSize: 13, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
              }} />
            </div>
          </div>

          {(actorFilter || actionFilter || dateFrom || dateTo) && (
            <button onClick={() => { setActorFilter(''); setActionFilter(''); setDateFrom(''); setDateTo(''); setActiveGroup('All Actions'); setPage(1) }}
              style={{ marginTop: 10, padding: '5px 14px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              ✕ Clear Filters
            </button>
          )}
        </div>

        {/* Audit Log Table */}
        <div style={{ background: 'white', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 60 }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>⏳</div>
              Loading audit trail...
            </div>
          ) : data.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 0', color: '#94a3b8' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
              <div style={{ fontWeight: 600, color: '#64748b', marginBottom: 4 }}>No audit entries found</div>
              <div style={{ fontSize: 13 }}>Try adjusting your filters</div>
            </div>
          ) : (
            <>
              {/* Timeline */}
              <div style={{ padding: '0 24px' }}>
                {data.items.map((entry, i) => {
                  const rc = roleColors[entry.actor_role] || { bg: '#f8fafc', color: '#475569' }
                  return (
                    <div key={entry.id} style={{ display: 'flex', gap: 16, paddingTop: 16, paddingBottom: 16, borderBottom: i < data.items.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                      {/* Timeline dot */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%', background: '#f8fafc',
                          border: `2px solid ${entry.color}20`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 16, flexShrink: 0
                        }}>{entry.icon}</div>
                        {i < data.items.length - 1 && (
                          <div style={{ width: 2, flex: 1, background: '#f1f5f9', marginTop: 6, minHeight: 16 }} />
                        )}
                      </div>

                      {/* Content */}
                      <div style={{ flex: 1, paddingBottom: 4 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            {/* Action badge */}
                            <span style={{
                              background: `${entry.color}15`, color: entry.color,
                              padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                              letterSpacing: 0.3
                            }}>{entry.action.replace(/_/g, ' ')}</span>
                            {/* Actor */}
                            <span style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>{entry.actor}</span>
                            {entry.actor_role && (
                              <span style={{ ...rc, padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 600 }}>
                                {entry.actor_role.toUpperCase()}
                              </span>
                            )}
                          </div>
                          {/* Time */}
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontSize: 12, color: '#64748b' }}>{timeAgo(entry.created_at)}</div>
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>{formatTime(entry.created_at)}</div>
                          </div>
                        </div>

                        {/* Detail */}
                        {entry.detail && (
                          <div style={{ fontSize: 13, color: '#475569', marginTop: 2, lineHeight: 1.5 }}>
                            {entry.detail}
                          </div>
                        )}

                        {/* Entity link */}
                        {entry.entity_type === 'report' && entry.entity_id && (
                          <button onClick={() => navigate(`/reports/${entry.entity_id}`)}
                            style={{ marginTop: 6, padding: '3px 10px', background: '#eff6ff', color: '#1d4ed8', border: 'none', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                            View Report →
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Pagination */}
              {data.total > PAGE_SIZE && (
                <div style={{ padding: '0 24px 20px' }}>
                  <Pagination
                    page={page}
                    totalPages={data.total_pages}
                    totalItems={data.total}
                    pageSize={PAGE_SIZE}
                    onPageChange={handlePageChange}
                    label="events"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
