import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import api from '../api'
import Sidebar from '../components/Sidebar'
import Pagination from '../components/Pagination'
import { useLayout } from '../hooks/useLayout'

const STAFF_PAGE_SIZE = 8

export default function HRDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [staffPage, setStaffPage] = useState(1)
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { marginLeft, padding, isMobile } = useLayout()

  useEffect(() => {
    if (user.role !== 'hr' && user.role !== 'admin') { navigate('/dashboard'); return }
    api.get('/dashboard/hr').then(res => setData(res.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 12 }}>
        <p style={{ margin: '0 0 6px', fontWeight: 700, color: '#1e293b' }}>{label}</p>
        {payload.map(p => (
          <p key={p.name} style={{ margin: '2px 0', color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
        ))}
      </div>
    )
  }

  const PieTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    return (
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
        <p style={{ margin: 0, color: payload[0].payload.color, fontWeight: 700 }}>{payload[0].name}: {payload[0].value}</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>HR Dashboard</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Institution-wide reporting analytics</p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: 80 }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
            Loading dashboard...
          </div>
        ) : (
          <>
            {/* ── KPI Stats ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: isMobile ? 10 : 16, marginBottom: 24 }}>
              {[
                { label: 'Total Reports', value: data?.total_reports ?? 0, color: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', icon: '📋', sub: 'all time' },
                { label: 'Total Staff', value: data?.total_staff ?? 0, color: 'linear-gradient(135deg,#7c3aed,#a855f7)', icon: '👥', sub: 'active' },
                { label: 'Pending Approvals', value: data?.pending_approvals ?? 0, color: 'linear-gradient(135deg,#d97706,#f59e0b)', icon: '⏳', sub: 'need action' },
                { label: 'Compliance Rate', value: `${data?.compliance_rate ?? 0}%`, color: 'linear-gradient(135deg,#16a34a,#22c55e)', icon: '📊', sub: 'approved/total' },
              ].map(stat => (
                <div key={stat.label} style={{ background: stat.color, borderRadius: 14, padding: '20px 24px', color: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>{stat.icon}</div>
                  <div style={{ fontSize: 30, fontWeight: 800 }}>{stat.value}</div>
                  <div style={{ fontSize: 12, opacity: 0.75, marginTop: 2 }}>{stat.label}</div>
                  <div style={{ fontSize: 10, opacity: 0.55, marginTop: 1 }}>{stat.sub}</div>
                </div>
              ))}
            </div>

            {/* ── Row 1: Submission Trend + Pie ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>

              {/* Area chart — submission trend */}
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📈 Submission Trend (Last 8 Weeks)</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={data?.submission_trend || []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSubmitted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2d6a9f" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#2d6a9f" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorApproved" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16a34a" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#16a34a" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                    <Area type="monotone" dataKey="submitted" name="Submitted" stroke="#2d6a9f" strokeWidth={2} fill="url(#colorSubmitted)" dot={{ r: 3, fill: '#2d6a9f' }} />
                    <Area type="monotone" dataKey="approved" name="Approved" stroke="#16a34a" strokeWidth={2} fill="url(#colorApproved)" dot={{ r: 3, fill: '#16a34a' }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Pie chart — status breakdown */}
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>🥧 Status Breakdown</h2>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={(data?.status_chart || []).filter(d => d.value > 0)} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                      {(data?.status_chart || []).map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {(data?.status_chart || []).filter(d => d.value > 0).map(s => (
                    <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
                        <span style={{ color: '#475569' }}>{s.name}</span>
                      </div>
                      <span style={{ fontWeight: 700, color: '#1e293b' }}>{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Row 2: Department Bar + Quick Actions ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>

              {/* Bar chart — department compliance */}
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 20px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>🏢 Department Compliance</h2>
                {data?.dept_compliance?.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8', fontSize: 13 }}>
                    No departments configured yet.<br />
                    <span onClick={() => navigate('/users')} style={{ color: '#2d6a9f', cursor: 'pointer', fontWeight: 600 }}>Add departments →</span>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={data?.dept_compliance || []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="dept" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="%" />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="compliance" name="Compliance %" radius={[6, 6, 0, 0]}>
                        {(data?.dept_compliance || []).map((entry, i) => (
                          <Cell key={i} fill={entry.compliance >= 80 ? '#16a34a' : entry.compliance >= 50 ? '#d97706' : '#dc2626'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Quick Actions */}
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>⚡ Quick Actions</h2>
                {[
                  { icon: '✅', label: 'Review Pending', desc: `${data?.pending_approvals} awaiting approval`, color: '#fef9c3', text: '#a16207', path: '/approvals' },
                  { icon: '📋', label: 'Monthly Report', desc: 'View compiled summaries', color: '#eff6ff', text: '#1d4ed8', path: '/monthly' },
                  { icon: '📈', label: 'KPI Dashboard', desc: 'Check performance scores', color: '#f0fdf4', text: '#16a34a', path: '/kpi' },
                  { icon: '👥', label: 'Manage Users', desc: 'Staff accounts & roles', color: '#f5f3ff', text: '#7c3aed', path: '/users' },
                ].map(action => (
                  <div key={action.label} onClick={() => navigate(action.path)}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 10, cursor: 'pointer', marginBottom: 8, background: action.color }}
                    onMouseEnter={e => e.currentTarget.style.opacity = '0.8'}
                    onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                    <span style={{ fontSize: 20 }}>{action.icon}</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: action.text }}>{action.label}</div>
                      <div style={{ fontSize: 11, color: action.text, opacity: 0.75 }}>{action.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Staff Table ── */}
            <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>👥 Staff Report Summary ({data?.staff_summary?.length || 0})</h2>
                <button onClick={() => navigate('/users')} style={{ padding: '6px 14px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  Manage Users →
                </button>
              </div>
              {!data?.staff_summary?.length ? (
                <p style={{ color: '#94a3b8', fontSize: 13 }}>No staff data available</p>
              ) : (() => {
                const pagedStaff = data.staff_summary.slice((staffPage-1)*STAFF_PAGE_SIZE, staffPage*STAFF_PAGE_SIZE)
                return (
                <>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      {['Staff Member', 'Staff No', 'Total', 'Approved', 'Pending', 'Drafts', 'Compliance'].map(h => (
                        <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pagedStaff.map(s => (
                      <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: 11, flexShrink: 0 }}>
                              {s.name?.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 600, color: '#1e293b' }}>{s.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 14px', color: '#64748b' }}>{s.staff_no}</td>
                        <td style={{ padding: '12px 14px', fontWeight: 600, color: '#1e293b' }}>{s.total}</td>
                        <td style={{ padding: '12px 14px', color: '#16a34a', fontWeight: 600 }}>{s.approved}</td>
                        <td style={{ padding: '12px 14px', color: '#d97706', fontWeight: 600 }}>{s.pending}</td>
                        <td style={{ padding: '12px 14px', color: '#64748b' }}>{s.draft}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, background: '#f1f5f9', borderRadius: 99, height: 6 }}>
                              <div style={{ width: `${s.compliance}%`, height: '100%', borderRadius: 99, background: s.compliance >= 80 ? '#16a34a' : s.compliance >= 50 ? '#d97706' : '#dc2626' }} />
                            </div>
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#475569', minWidth: 36 }}>{s.compliance}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  page={staffPage}
                  totalPages={Math.ceil(data.staff_summary.length / STAFF_PAGE_SIZE)}
                  totalItems={data.staff_summary.length}
                  pageSize={STAFF_PAGE_SIZE}
                  onPageChange={setStaffPage}
                  label="staff members"
                />
                </>
                )})()
              }
            </div>
          </>
        )}
      </div>
    </div>
  )
}
