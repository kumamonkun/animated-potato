import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import api from '../api'
import Sidebar from '../components/Sidebar'
import DeadlineCountdown from '../components/DeadlineCountdown'
import { useIsMobile, useIsTablet } from '../hooks/useMediaQuery'

const statusStyle = {
  approved: { background: '#dcfce7', color: '#16a34a' },
  submitted: { background: '#fef9c3', color: '#a16207' },
  draft: { background: '#f1f5f9', color: '#475569' },
  rejected: { background: '#fee2e2', color: '#dc2626' },
  changes_requested: { background: '#ffedd5', color: '#c2410c' },
}

const barColors = {
  approved: '#16a34a', submitted: '#d97706', draft: '#64748b', missing: '#f1f5f9', changes_requested: '#c2410c'
}

export default function StaffDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const isMobile = useIsMobile()
  const isTablet = useIsTablet()
  const marginLeft = isMobile ? 0 : isTablet ? 64 : 240
  const padding = isMobile ? '64px 16px 24px' : '32px'

  useEffect(() => {
    api.get('/dashboard/staff').then(res => setData(res.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 12 }}>
        <p style={{ margin: '0 0 4px', fontWeight: 700, color: '#1e293b' }}>{label}</p>
        {payload.map(p => <p key={p.name} style={{ margin: '2px 0', color: p.fill || '#1e293b' }}>{p.name}: <strong>{p.value}h</strong></p>)}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>
              Good day, {user.full_name?.split(' ')[0]} 👋
            </h1>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Here's your reporting overview</p>
          </div>
          <button onClick={() => navigate('/report/new')} style={{
            padding: '10px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
            color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer'
          }}>+ New Report</button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: 80, fontSize: 15 }}>Loading...</div>
        ) : (
          <>
            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: isMobile ? 10 : 16, marginBottom: 24 }}>
              {[
                { label: 'Total Reports', value: data?.total_reports ?? 0, color: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', icon: '📋' },
                { label: 'Approved', value: data?.approved ?? 0, color: 'linear-gradient(135deg,#16a34a,#22c55e)', icon: '✅' },
                { label: 'Pending Review', value: data?.pending ?? 0, color: 'linear-gradient(135deg,#d97706,#f59e0b)', icon: '⏳' },
                { label: 'Drafts', value: data?.draft ?? 0, color: 'linear-gradient(135deg,#475569,#64748b)', icon: '📄' },
              ].map(stat => (
                <div key={stat.label} style={{ background: stat.color, borderRadius: 14, padding: '20px 24px', color: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>{stat.icon}</div>
                  <div style={{ fontSize: 32, fontWeight: 800 }}>{stat.value}</div>
                  <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Deadline Countdown Banner */}
            <DeadlineCountdown />

            {/* Changes Requested Alert */}
            {data?.changes_requested > 0 && (
              <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 10, padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>⚠️</span>
                  <span style={{ color: '#c2410c', fontWeight: 600, fontSize: 14 }}>
                    {data.changes_requested} report{data.changes_requested > 1 ? 's' : ''} need{data.changes_requested === 1 ? 's' : ''} changes
                  </span>
                </div>
                <button onClick={() => navigate('/reports?status=changes_requested')} style={{ background: '#c2410c', color: 'white', border: 'none', borderRadius: 7, padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  View →
                </button>
              </div>
            )}

            {/* ── Charts Row ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr', gap: 20, marginBottom: 20 }}>

              {/* Hours per week bar chart */}
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📊 Hours per Week (Last 8 Weeks)</h2>
                {!data?.weekly_hours?.some(w => w.hours > 0) ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8', fontSize: 13 }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
                    No hour data yet — submit your first report!
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={data?.weekly_hours || []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="hours" name="Hours" radius={[5, 5, 0, 0]}>
                        {(data?.weekly_hours || []).map((entry, i) => (
                          <Cell key={i} fill={barColors[entry.status] || '#e2e8f0'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
                {/* Legend */}
                <div style={{ display: 'flex', gap: 14, marginTop: 10, flexWrap: 'wrap' }}>
                  {[
                    { color: '#16a34a', label: 'Approved' },
                    { color: '#d97706', label: 'Submitted' },
                    { color: '#64748b', label: 'Draft' },
                    { color: '#e2e8f0', label: 'No Report' },
                  ].map(l => (
                    <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#64748b' }}>
                      <div style={{ width: 10, height: 10, borderRadius: 3, background: l.color }} />
                      {l.label}
                    </div>
                  ))}
                </div>
              </div>

              {/* Pie — activity category breakdown */}
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>🥧 Activity Breakdown</h2>
                <p style={{ margin: '0 0 12px', fontSize: 11, color: '#94a3b8' }}>Approved reports only</p>
                {!data?.category_chart?.length ? (
                  <div style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8', fontSize: 12 }}>
                    No approved reports yet
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={150}>
                      <PieChart>
                        <Pie data={data.category_chart} cx="50%" cy="50%" innerRadius={35} outerRadius={65} paddingAngle={3} dataKey="hours">
                          {data.category_chart.map((_, i) => (
                            <Cell key={i} fill={['#1e3a5f','#16a34a','#d97706','#7c3aed','#dc2626'][i % 5]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => [`${v}h`, 'Hours']} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {data.category_chart.map((c, i) => (
                        <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: ['#1e3a5f','#16a34a','#d97706','#7c3aed','#dc2626'][i % 5] }} />
                            <span style={{ color: '#475569' }}>{c.name}</span>
                          </div>
                          <span style={{ fontWeight: 700, color: '#1e293b' }}>{c.hours}h</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Recent Reports */}
            <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1e293b' }}>Recent Submissions</h2>
                <button onClick={() => navigate('/reports')} style={{ background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: 7, padding: '7px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  View All →
                </button>
              </div>

              {!data?.recent_reports?.length ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: '#94a3b8' }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
                  <div style={{ fontWeight: 600, marginBottom: 6, color: '#64748b' }}>No reports yet</div>
                  <div style={{ fontSize: 13, marginBottom: 16 }}>Create your first weekly report to get started</div>
                  <button onClick={() => navigate('/report/new')} style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                    Create Report
                  </button>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                      {['Week Period', 'Total Hours', 'Status', 'Submitted', ''].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '8px 12px', color: '#94a3b8', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_reports.map(r => (
                      <tr key={r.id} style={{ borderBottom: '1px solid #f8fafc', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        onClick={() => navigate(`/reports/${r.id}`)}>
                        <td style={{ padding: '12px', color: '#1e293b', fontWeight: 500 }}>{r.week_start} → {r.week_end}</td>
                        <td style={{ padding: '12px', color: '#475569' }}>{r.total_hours}h</td>
                        <td style={{ padding: '12px' }}>
                          <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, ...(statusStyle[r.status] || statusStyle.draft) }}>
                            {r.status?.replace('_', ' ')}
                          </span>
                        </td>
                        <td style={{ padding: '12px', color: '#94a3b8', fontSize: 13 }}>
                          {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}
                        </td>
                        <td style={{ padding: '12px', color: '#3b82f6', fontSize: 13 }}>View →</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
