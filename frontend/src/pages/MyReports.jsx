import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import Pagination from '../components/Pagination'
import { useLayout } from '../hooks/useLayout'

const statusStyle = {
  approved: { background: '#dcfce7', color: '#16a34a' },
  submitted: { background: '#fef9c3', color: '#a16207' },
  draft: { background: '#f1f5f9', color: '#475569' },
  rejected: { background: '#fee2e2', color: '#dc2626' },
  changes_requested: { background: '#ffedd5', color: '#c2410c' },
}

const STATUS_OPTIONS = ['all', 'draft', 'submitted', 'approved', 'rejected', 'changes_requested']
const PAGE_SIZE = 10

export default function MyReports() {
  const [data, setData] = useState({ items: [], total: 0, total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const navigate = useNavigate()
  const { marginLeft, padding, isMobile } = useLayout()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const statusParam = searchParams.get('status')
    if (statusParam) setFilter(statusParam)
  }, [])

  useEffect(() => { fetchReports(page) }, [filter, page])

  function fetchReports(pg = 1) {
    setLoading(true)
    const statusQ = filter !== 'all' ? `&status=${filter}` : ''
    api.get(`/reports/?page=${pg}&page_size=${PAGE_SIZE}${statusQ}`)
      .then(res => setData(res.data)).catch(() => {}).finally(() => setLoading(false))
  }

  function handleFilterChange(f) { setFilter(f); setPage(1) }
  function handlePageChange(pg) { setPage(pg); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />
      <div style={{ marginLeft, flex: 1, padding }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>My Reports</h1>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>{data.total} report{data.total !== 1 ? 's' : ''} total</p>
          </div>
          <button onClick={() => navigate('/report/new')} style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>+ New Report</button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {STATUS_OPTIONS.map(s => (
            <button key={s} onClick={() => handleFilterChange(s)} style={{ padding: '7px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: filter === s ? 'none' : '1.5px solid #e2e8f0', background: filter === s ? 'linear-gradient(135deg,#1e3a5f,#2d6a9f)' : 'white', color: filter === s ? 'white' : '#475569' }}>
              {s === 'all' ? `All (${data.total})` : s.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div style={{ background: 'white', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 60 }}><div style={{ fontSize: 28, marginBottom: 8 }}>⏳</div>Loading...</div>
          ) : data.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 0', color: '#94a3b8' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
              <div style={{ fontWeight: 600, color: '#64748b', marginBottom: 6 }}>No reports found</div>
              <div style={{ fontSize: 13, marginBottom: 16 }}>{filter === 'all' ? 'Create your first weekly report' : `No ${filter.replace('_', ' ')} reports`}</div>
              {filter === 'all' && <button onClick={() => navigate('/report/new')} style={{ padding: '9px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Create Report</button>}
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #f1f5f9' }}>
                  {(isMobile ? ['Week', 'Status', ''] : ['Week Period', 'Total Hours', 'Status', 'Submitted', 'Actions']).map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '12px 16px', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((r, i) => (
                  <tr key={r.id} style={{ borderBottom: i < data.items.length - 1 ? '1px solid #f1f5f9' : 'none' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{r.week_start}</div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>to {r.week_end}</div>
                    </td>
                    {!isMobile && <td style={{ padding: '14px 16px', color: '#475569', fontWeight: 500 }}>{r.total_hours}h</td>}
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, ...(statusStyle[r.status] || statusStyle.draft) }}>{r.status?.replace('_', ' ')}</span>
                    </td>
                    {!isMobile && <td style={{ padding: '14px 16px', color: '#94a3b8', fontSize: 13 }}>{r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}</td>}
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => navigate(`/reports/${r.id}`)} style={{ padding: '5px 12px', background: '#eff6ff', color: '#1d4ed8', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>View</button>
                        {(r.status === 'draft' || r.status === 'changes_requested') && (
                          <button onClick={() => navigate(`/report/edit/${r.id}`)} style={{ padding: '5px 12px', background: '#f0fdf4', color: '#16a34a', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Edit</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && data.total > PAGE_SIZE && (
            <div style={{ padding: '0 16px 16px' }}>
              <Pagination page={page} totalPages={data.total_pages} totalItems={data.total} pageSize={PAGE_SIZE} onPageChange={handlePageChange} label="reports" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
