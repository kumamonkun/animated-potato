import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { apiUrl } from '../config'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function MonthlyReports() {
  const navigate = useNavigate()
  const { marginLeft, padding, isMobile } = useLayout()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [staffDetail, setStaffDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  function downloadMonthlyPDF() {
    const token = localStorage.getItem('token')
    const url = apiUrl(`/exports/monthly/${year}/${month}`)
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = `TCRS_Monthly_${year}_${String(month).padStart(2,'0')}.pdf`
        a.click()
      })
  }

  function downloadMonthlyXLSX() {
    const token = localStorage.getItem('token')
    fetch(apiUrl(`/exports/monthly/${year}/${month}/xlsx`), {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.blob())
      .then(blob => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = `TCRS_Monthly_${year}_${String(month).padStart(2,'0')}.xlsx`
        a.click()
      })
  }

  function fetchSummary() {
    setLoading(true)
    setData(null)
    setSelectedStaff(null)
    api.get(`/monthly/monthly/${year}/${month}`)
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchSummary() }, [])

  function viewStaff(userId) {
    setSelectedStaff(userId)
    setDetailLoading(true)
    api.get(`/monthly/monthly/${year}/${month}/staff/${userId}`)
      .then(res => setStaffDetail(res.data))
      .catch(() => {})
      .finally(() => setDetailLoading(false))
  }

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i)

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>Monthly Reports</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Compiled summaries of approved weekly reports</p>
        </div>

        {/* Filter Bar */}
        <div style={{ background: 'white', borderRadius: 14, padding: 20, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>MONTH</label>
            <select value={month} onChange={e => setMonth(Number(e.target.value))} style={{
              padding: '8px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8,
              fontSize: 14, outline: 'none', background: 'white', color: '#1e293b'
            }}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>YEAR</label>
            <select value={year} onChange={e => setYear(Number(e.target.value))} style={{
              padding: '8px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8,
              fontSize: 14, outline: 'none', background: 'white', color: '#1e293b'
            }}>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div style={{ marginTop: 18 }}>
            <button onClick={fetchSummary} style={{
              padding: '9px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
              color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer'
            }}>Generate Report</button>
            {data && (
              <>
                <button onClick={downloadMonthlyPDF} style={{
                  padding: '9px 20px', background: '#dc2626',
                  color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer'
                }}>⬇ PDF</button>
                <button onClick={downloadMonthlyXLSX} style={{
                  padding: '9px 20px', background: '#16a34a',
                  color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer'
                }}>⬇ Excel</button>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: 60 }}>Generating report...</div>
        ) : data ? (
          <div style={{ display: 'grid', gridTemplateColumns: selectedStaff ? '1fr 1fr' : '1fr', gap: 20 }}>
            {/* Left: Summary */}
            <div>
              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 }}>
                {[
                  { label: 'Total Reports', value: data.total_approved_reports, color: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', icon: '📋' },
                  { label: 'Staff Reported', value: `${data.total_staff_reported}/${data.total_staff}`, color: 'linear-gradient(135deg,#7c3aed,#a855f7)', icon: '👥' },
                  { label: 'Compliance', value: `${data.compliance_rate}%`, color: 'linear-gradient(135deg,#16a34a,#22c55e)', icon: '📊' },
                ].map(s => (
                  <div key={s.label} style={{ background: s.color, borderRadius: 12, padding: '16px 18px', color: 'white' }}>
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>{s.value}</div>
                    <div style={{ fontSize: 11, opacity: 0.8, marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Staff Table */}
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <h2 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#1e293b' }}>
                  📋 {data.month_name} — Staff Summary
                </h2>
                {data.staff_summaries.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
                    <div style={{ fontWeight: 600, color: '#64748b' }}>No approved reports for this month</div>
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc' }}>
                        {['Staff Member', 'Reports', 'Total Hours', 'Top Category', ''].map(h => (
                          <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.staff_summaries.map(s => {
                        const topCat = Object.entries(s.category_breakdown).sort((a, b) => b[1] - a[1])[0]
                        return (
                          <tr key={s.user_id}
                            style={{ borderBottom: '1px solid #f1f5f9', background: selectedStaff === s.user_id ? '#eff6ff' : 'transparent' }}
                            onMouseEnter={e => { if (selectedStaff !== s.user_id) e.currentTarget.style.background = '#f8fafc' }}
                            onMouseLeave={e => { if (selectedStaff !== s.user_id) e.currentTarget.style.background = 'transparent' }}>
                            <td style={{ padding: '12px 14px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                  width: 30, height: 30, background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
                                  borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  color: 'white', fontWeight: 700, fontSize: 11
                                }}>{s.name?.split(' ').map(n => n[0]).join('')}</div>
                                <div>
                                  <div style={{ fontWeight: 600, color: '#1e293b' }}>{s.name}</div>
                                  <div style={{ fontSize: 11, color: '#94a3b8' }}>{s.staff_no}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '12px 14px', color: '#475569', fontWeight: 600 }}>{s.total_reports}</td>
                            <td style={{ padding: '12px 14px', color: '#475569', fontWeight: 600 }}>{s.total_hours}h</td>
                            <td style={{ padding: '12px 14px' }}>
                              {topCat && <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>{topCat[0]}</span>}
                            </td>
                            <td style={{ padding: '12px 14px' }}>
                              <button onClick={() => viewStaff(s.user_id)} style={{
                                padding: '5px 12px', background: '#eff6ff', color: '#1d4ed8',
                                border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer'
                              }}>Detail →</button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Right: Staff Detail Panel */}
            {selectedStaff && (
              <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', height: 'fit-content' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>Staff Detail</h2>
                  <button onClick={() => { setSelectedStaff(null); setStaffDetail(null) }} style={{
                    background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '4px 10px',
                    fontSize: 12, cursor: 'pointer', color: '#64748b'
                  }}>✕ Close</button>
                </div>
                {detailLoading ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: 40 }}>Loading...</div>
                ) : staffDetail ? (
                  <>
                    <div style={{ background: '#f8fafc', borderRadius: 10, padding: '14px', marginBottom: 16 }}>
                      <div style={{ fontWeight: 700, color: '#1e293b', fontSize: 15 }}>{staffDetail.user.name}</div>
                      <div style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>{staffDetail.user.staff_no} • {staffDetail.user.email}</div>
                      <div style={{ display: 'flex', gap: 16, marginTop: 10 }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: 800, fontSize: 20, color: '#1e3a5f' }}>{staffDetail.total_reports}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>Reports</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: 800, fontSize: 20, color: '#16a34a' }}>{staffDetail.total_hours}h</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>Hours</div>
                        </div>
                      </div>
                    </div>
                    {staffDetail.reports.map((r, i) => (
                      <div key={r.id} style={{ marginBottom: 14, border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                        <div style={{ background: '#f8fafc', padding: '10px 14px', fontWeight: 600, color: '#1e293b', fontSize: 13 }}>
                          📅 {r.week_start} → {r.week_end} • {r.total_hours}h
                        </div>
                        <div style={{ padding: '10px 14px' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                            <thead>
                              <tr>
                                {['Category', 'Activity', 'Hrs'].map(h => (
                                  <th key={h} style={{ textAlign: 'left', padding: '4px 6px', color: '#94a3b8', fontWeight: 600, fontSize: 10, textTransform: 'uppercase' }}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {r.items.map((item, j) => (
                                <tr key={j} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <td style={{ padding: '5px 6px', color: '#475569' }}>{item.category}</td>
                                  <td style={{ padding: '5px 6px', color: '#1e293b' }}>{item.activity_title}</td>
                                  <td style={{ padding: '5px 6px', color: '#475569' }}>{item.hours}h</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </>
                ) : null}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
