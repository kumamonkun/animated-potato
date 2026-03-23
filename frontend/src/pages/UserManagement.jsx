import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import Pagination from '../components/Pagination'
import { useLayout } from '../hooks/useLayout'

const ROLES = ['staff', 'hod', 'hr', 'admin']
const PAGE_SIZE = 10

const roleColors = {
  staff: { background: '#eff6ff', color: '#1d4ed8' },
  hod: { background: '#f0fdf4', color: '#16a34a' },
  hr: { background: '#fdf4ff', color: '#9333ea' },
  admin: { background: '#fff1f2', color: '#e11d48' },
}

export default function UserManagement() {
  const [data, setData] = useState({ items: [], total: 0, total_pages: 1 })
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState('all')
  const [page, setPage] = useState(1)
  const [editUser, setEditUser] = useState(null)
  const [saving, setSaving] = useState(false)
  const [showAddDept, setShowAddDept] = useState(false)
  const [newDept, setNewDept] = useState({ name: '', campus: '' })
  const [toast, setToast] = useState(null)
  const navigate = useNavigate()
  const { marginLeft, padding, isMobile } = useLayout()
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}')

  useEffect(() => {
    api.get('/admin/departments').then(res => setDepartments(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [page, filterRole])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => { setPage(1); fetchUsers(1) }, 400)
    return () => clearTimeout(timer)
  }, [search])

  function fetchUsers(pg = page) {
    setLoading(true)
    const params = new URLSearchParams({ page: pg, page_size: PAGE_SIZE })
    if (search) params.append('search', search)
    if (filterRole !== 'all') params.append('role', filterRole)
    api.get(`/admin/users?${params}`)
      .then(res => setData(res.data))
      .catch(() => navigate('/hr'))
      .finally(() => setLoading(false))
  }

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  function handlePageChange(pg) {
    setPage(pg)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleFilterRole(role) {
    setFilterRole(role)
    setPage(1)
  }

  async function saveUser() {
    setSaving(true)
    try {
      await api.patch(`/admin/users/${editUser.id}`, {
        role: editUser.role,
        status: editUser.status,
        department_id: editUser.department_id || null
      })
      showToast('User updated successfully')
      setEditUser(null)
      fetchUsers()
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to update user', 'error')
    } finally { setSaving(false) }
  }

  async function deactivateUser(userId) {
    if (!confirm('Deactivate this user?')) return
    try {
      await api.delete(`/admin/users/${userId}`)
      showToast('User deactivated')
      fetchUsers()
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to deactivate', 'error')
    }
  }

  async function addDepartment() {
    if (!newDept.name) return
    try {
      const res = await api.post('/admin/departments', newDept)
      setDepartments([...departments, { ...res.data, staff_count: 0 }])
      setNewDept({ name: '', campus: '' })
      setShowAddDept(false)
      showToast('Department added')
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to add department', 'error')
    }
  }

  const inp = {
    width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0',
    borderRadius: 8, fontSize: 13, outline: 'none', boxSizing: 'border-box',
    background: 'white', color: '#1e293b', fontFamily: 'inherit'
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />

      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 999, background: toast.type === 'error' ? '#dc2626' : '#16a34a', color: 'white', padding: '12px 20px', borderRadius: 10, fontSize: 13, fontWeight: 600, boxShadow: '0 4px 16px rgba(0,0,0,0.2)' }}>
          {toast.type === 'error' ? '⚠️' : '✅'} {toast.msg}
        </div>
      )}

      <div style={{ marginLeft, flex: 1, padding }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>User Management</h1>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>{data.total} users total</p>
          </div>
        </div>

        {/* Departments */}
        <div style={{ background: 'white', borderRadius: 14, padding: 20, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>🏢 Departments</h2>
            <button onClick={() => setShowAddDept(!showAddDept)} style={{ padding: '6px 14px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              + Add Department
            </button>
          </div>
          {showAddDept && (
            <div style={{ display: 'flex', gap: 10, marginBottom: 14, padding: 14, background: '#f8fafc', borderRadius: 10 }}>
              <input value={newDept.name} onChange={e => setNewDept({ ...newDept, name: e.target.value })} placeholder="Department name" style={{ ...inp, flex: 1 }} />
              <input value={newDept.campus} onChange={e => setNewDept({ ...newDept, campus: e.target.value })} placeholder="Campus (optional)" style={{ ...inp, flex: 1 }} />
              <button onClick={addDepartment} style={{ padding: '8px 16px', background: '#16a34a', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Add</button>
              <button onClick={() => setShowAddDept(false)} style={{ padding: '8px 12px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>Cancel</button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {departments.length === 0 ? (
              <span style={{ color: '#94a3b8', fontSize: 13 }}>No departments yet</span>
            ) : departments.map(d => (
              <div key={d.id} style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 16px', border: '1px solid #e2e8f0', minWidth: 140 }}>
                <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>{d.name}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{d.campus && `${d.campus} • `}{d.staff_count} staff</div>
              </div>
            ))}
          </div>
        </div>

        {/* Users Table */}
        <div style={{ background: 'white', borderRadius: 14, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>

          {/* Search + Filter */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="🔍  Search by name, email or staff no..."
              style={{ ...inp, flex: 1 }}
            />
            <select value={filterRole} onChange={e => handleFilterRole(e.target.value)} style={{ ...inp, width: 160 }}>
              <option value="all">All Roles</option>
              {ROLES.map(r => <option key={r} value={r}>{r.toUpperCase()}</option>)}
            </select>
          </div>

          {/* Role filter pills */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            {['all', ...ROLES].map(r => (
              <button key={r} onClick={() => handleFilterRole(r)} style={{
                padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                border: filterRole === r ? 'none' : '1.5px solid #e2e8f0',
                background: filterRole === r ? 'linear-gradient(135deg,#1e3a5f,#2d6a9f)' : 'white',
                color: filterRole === r ? 'white' : '#475569'
              }}>
                {r === 'all' ? 'All' : r.toUpperCase()}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 48 }}>Loading...</div>
          ) : data.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8', fontSize: 13 }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>👤</div>
              No users found{search ? ` for "${search}"` : ''}
            </div>
          ) : (
            <>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    {['User', 'Staff No', 'Role', 'Department', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32,
                            background: u.status === 'active' ? 'linear-gradient(135deg,#1e3a5f,#2d6a9f)' : '#e2e8f0',
                            borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: u.status === 'active' ? 'white' : '#94a3b8', fontWeight: 700, fontSize: 11, flexShrink: 0
                          }}>{u.full_name?.split(' ').map(n => n[0]).join('').toUpperCase()}</div>
                          <div>
                            <div style={{ fontWeight: 600, color: u.status === 'inactive' ? '#94a3b8' : '#1e293b' }}>{u.full_name}</div>
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', color: '#64748b' }}>{u.staff_no}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ ...(roleColors[u.role] || {}), padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                          {u.role?.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', color: '#64748b' }}>{u.department || '—'}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                          background: u.status === 'active' ? '#dcfce7' : '#f1f5f9',
                          color: u.status === 'active' ? '#16a34a' : '#94a3b8'
                        }}>{u.status}</span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => setEditUser({ ...u })} style={{ padding: '4px 10px', background: '#eff6ff', color: '#1d4ed8', border: 'none', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Edit</button>
                          {u.status === 'active' && u.id !== currentUser.id && (
                            <button onClick={() => deactivateUser(u.id)} style={{ padding: '4px 10px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Deactivate</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <Pagination
                page={page}
                totalPages={data.total_pages}
                totalItems={data.total}
                pageSize={PAGE_SIZE}
                onPageChange={handlePageChange}
                label="users"
              />
            </>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: 'white', borderRadius: 16, padding: 28, width: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#1e293b' }}>Edit User</h2>
            <p style={{ margin: '0 0 20px', fontSize: 13, color: '#64748b' }}>{editUser.full_name}</p>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>Role</label>
              <select value={editUser.role} onChange={e => setEditUser({ ...editUser, role: e.target.value })} style={{ ...inp }}>
                {ROLES.map(r => <option key={r} value={r}>{r.toUpperCase()}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>Department</label>
              <select value={editUser.department_id || ''} onChange={e => setEditUser({ ...editUser, department_id: e.target.value })} style={{ ...inp }}>
                <option value="">— No Department —</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>Status</label>
              <select value={editUser.status} onChange={e => setEditUser({ ...editUser, status: e.target.value })} style={{ ...inp }}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={saveUser} disabled={saving} style={{ flex: 1, padding: '10px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button onClick={() => setEditUser(null)} style={{ padding: '10px 20px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
