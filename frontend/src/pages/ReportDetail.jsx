import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'
import { apiUrl } from '../config'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

const statusStyle = {
  approved: { background: '#dcfce7', color: '#16a34a' },
  submitted: { background: '#fef9c3', color: '#a16207' },
  draft: { background: '#f1f5f9', color: '#475569' },
  rejected: { background: '#fee2e2', color: '#dc2626' },
  changes_requested: { background: '#ffedd5', color: '#c2410c' },
}

export default function ReportDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { marginLeft, padding, isMobile } = useLayout()
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/reports/${id}/detail`)
      .then(res => setReport(res.data))
      .catch(() => navigate('/reports'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft: 240, flex: 1, padding: 32, textAlign: 'center', color: '#94a3b8' }}>Loading...</div>
    </div>
  )

  if (!report) return null

  const canEdit = report.status === 'draft' || report.status === 'changes_requested'

  function downloadPDF() {
    const token = localStorage.getItem('token')
    fetch(apiUrl(`/exports/report/${report.id}`), {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.blob())
      .then(blob => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = `TCRS_Report_${report.week_start}.pdf`
        a.click()
      })
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, fontSize: 13, color: '#64748b' }}>
          <span onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>Dashboard</span>
          <span>›</span>
          <span onClick={() => navigate('/reports')} style={{ cursor: 'pointer' }}>My Reports</span>
          <span>›</span>
          <span style={{ color: '#1e293b', fontWeight: 600 }}>Report Detail</span>
        </div>

        {/* Title row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>
              Week: {report.week_start} → {report.week_end}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <span style={{
                display: 'inline-block', padding: '4px 12px', borderRadius: 20,
                fontSize: 12, fontWeight: 600, ...(statusStyle[report.status] || statusStyle.draft)
              }}>{report.status?.replace('_', ' ')}</span>
              <span style={{ color: '#94a3b8', fontSize: 13 }}>{report.total_hours}h total</span>
              {report.submitted_at && (
                <span style={{ color: '#94a3b8', fontSize: 13 }}>
                  • Submitted {new Date(report.submitted_at).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={downloadPDF} style={{
            padding: '10px 20px', background: '#dc2626',
            color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer'
          }}>⬇ Download PDF</button>
          {canEdit && (
            <button onClick={() => navigate(`/report/edit/${report.id}`)} style={{
              padding: '10px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer'
            }}>✏️ Edit Report</button>
          )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 320px', gap: 20 }}>
          {/* Left column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Activities Table */}
            <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
              <h2 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>📌 Activities</h2>
              {report.items?.length === 0 ? (
                <p style={{ color: '#94a3b8', fontSize: 13 }}>No activities recorded</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      {['Category', 'Activity', 'Hours', 'Qty'].map(h => (
                        <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.items.map((item, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px' }}>
                          <span style={{
                            background: '#eff6ff', color: '#1d4ed8',
                            padding: '2px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600
                          }}>{item.category}</span>
                        </td>
                        <td style={{ padding: '10px 12px', color: '#1e293b', fontWeight: 500 }}>{item.activity_title}</td>
                        <td style={{ padding: '10px 12px', color: '#475569' }}>{item.hours}h</td>
                        <td style={{ padding: '10px 12px', color: '#475569' }}>{item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ borderTop: '2px solid #f1f5f9', background: '#f8fafc' }}>
                      <td colSpan={2} style={{ padding: '10px 12px', fontWeight: 700, color: '#1e293b' }}>Total</td>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#1e3a5f' }}>{report.total_hours}h</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>

            {/* Achievements */}
            {report.achievements && (
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>✅ Achievements</h2>
                <p style={{ margin: 0, color: '#374151', fontSize: 14, lineHeight: 1.7 }}>{report.achievements}</p>
              </div>
            )}

            {/* Challenges */}
            {report.challenges && (
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>⚠️ Challenges</h2>
                <p style={{ margin: 0, color: '#374151', fontSize: 14, lineHeight: 1.7 }}>{report.challenges}</p>
              </div>
            )}

            {/* Next Week Plan */}
            {report.next_week_plan && (
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>🗓 Plan for Next Week</h2>
                <p style={{ margin: 0, color: '#374151', fontSize: 14, lineHeight: 1.7 }}>{report.next_week_plan}</p>
              </div>
            )}
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Status Card */}
            <div style={{ background: 'white', borderRadius: 14, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1e293b' }}>Report Info</h3>
              {[
                { label: 'Status', value: <span style={{ ...statusStyle[report.status], padding: '2px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>{report.status?.replace('_', ' ')}</span> },
                { label: 'Week Start', value: report.week_start },
                { label: 'Week End', value: report.week_end },
                { label: 'Total Hours', value: `${report.total_hours}h` },
                { label: 'Submitted', value: report.submitted_at ? new Date(report.submitted_at).toLocaleDateString() : '—' },
                { label: 'Reviewed By', value: report.approver || '—' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b', fontSize: 13 }}>{item.label}</span>
                  <span style={{ color: '#1e293b', fontSize: 13, fontWeight: 500 }}>{item.value}</span>
                </div>
              ))}
            </div>

            {/* Approval History */}
            <div style={{ background: 'white', borderRadius: 14, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: '#1e293b' }}>📋 Approval History</h3>
              {!report.logs?.length ? (
                <p style={{ color: '#94a3b8', fontSize: 13, margin: 0 }}>No actions yet</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {report.logs.map((log, i) => (
                    <div key={i} style={{
                      background: '#f8fafc', borderRadius: 8, padding: '10px 12px',
                      borderLeft: `3px solid ${log.action === 'approved' ? '#16a34a' : log.action === 'rejected' ? '#dc2626' : '#d97706'}`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, fontSize: 12, color: '#1e293b', textTransform: 'capitalize' }}>
                          {log.action?.replace('_', ' ')}
                        </span>
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>
                          {log.created_at ? new Date(log.created_at).toLocaleDateString() : ''}
                        </span>
                      </div>
                      {log.comment && <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>{log.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
