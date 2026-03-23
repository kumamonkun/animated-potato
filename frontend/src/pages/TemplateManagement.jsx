import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Sidebar from '../components/Sidebar'
import { useLayout } from '../hooks/useLayout'

const ROLES = ['staff', 'hod', 'hr', 'admin', 'all']
const ROLE_LABELS = { staff: 'Staff / Lecturers', hod: 'HOD', hr: 'HR', admin: 'Admin', all: 'All Roles' }
const ROLE_COLORS = {
  staff: { bg: '#eff6ff', color: '#1d4ed8' },
  hod: { bg: '#f0fdf4', color: '#16a34a' },
  hr: { bg: '#fdf4ff', color: '#9333ea' },
  admin: { bg: '#fff1f2', color: '#e11d48' },
  all: { bg: '#f8fafc', color: '#475569' }
}

const SUGGESTED_CATEGORIES = [
  'Teaching', 'Curriculum Development', 'Student Support', 'Research',
  'Administration', 'Records Management', 'Student Services', 'Finance Support',
  'IT Support', 'Department Management', 'Staff Supervision', 'Meetings',
  'Community Service', 'Training & Development', 'Marketing', 'Other'
]

export default function TemplateManagement() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const { marginLeft, padding, isMobile } = useLayout()
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [expandedId, setExpandedId] = useState(null)

  const emptyForm = { name: '', role: 'staff', description: '', categories: [], default_items: [], is_default: false }
  const [form, setForm] = useState(emptyForm)
  const [newCategory, setNewCategory] = useState('')
  const [newItem, setNewItem] = useState({ category: '', activity_title: '', hours: 1, quantity: 1 })

  useEffect(() => {
    if (user.role !== 'hr' && user.role !== 'admin') navigate('/hr')
    fetchTemplates()
  }, [])

  function fetchTemplates() {
    api.get('/templates/').then(res => setTemplates(res.data)).catch(() => {}).finally(() => setLoading(false))
  }

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  function startCreate() {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(true)
    setExpandedId(null)
  }

  function startEdit(t) {
    setForm({ name: t.name, role: t.role, description: t.description || '', categories: [...t.categories], default_items: [...t.default_items], is_default: t.is_default })
    setEditingId(t.id)
    setShowForm(true)
  }

  function addCategory() {
    if (!newCategory || form.categories.includes(newCategory)) return
    setForm({ ...form, categories: [...form.categories, newCategory] })
    setNewCategory('')
  }

  function removeCategory(cat) {
    setForm({
      ...form,
      categories: form.categories.filter(c => c !== cat),
      default_items: form.default_items.filter(i => i.category !== cat)
    })
  }

  function addDefaultItem() {
    if (!newItem.activity_title || !newItem.category) return
    setForm({ ...form, default_items: [...form.default_items, { ...newItem }] })
    setNewItem({ category: form.categories[0] || '', activity_title: '', hours: 1, quantity: 1 })
  }

  function removeDefaultItem(idx) {
    setForm({ ...form, default_items: form.default_items.filter((_, i) => i !== idx) })
  }

  async function saveTemplate() {
    if (!form.name) { showToast('Template name is required', 'error'); return }
    if (form.categories.length === 0) { showToast('Add at least one category', 'error'); return }
    setSaving(true)
    try {
      if (editingId) {
        await api.patch(`/templates/${editingId}`, form)
        showToast('Template updated!')
      } else {
        await api.post('/templates/', form)
        showToast('Template created!')
      }
      fetchTemplates()
      setShowForm(false)
      setEditingId(null)
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save', 'error')
    } finally { setSaving(false) }
  }

  async function deleteTemplate(id) {
    if (!confirm('Delete this template?')) return
    await api.delete(`/templates/${id}`)
    showToast('Template deleted')
    fetchTemplates()
  }

  const inp = {
    width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0',
    borderRadius: 8, fontSize: 13, outline: 'none', boxSizing: 'border-box',
    background: 'white', color: '#1e293b', fontFamily: 'inherit'
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <Sidebar />

      {toast && (
        <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 999, background: toast.type === 'error' ? '#dc2626' : '#16a34a', color: 'white', padding: '12px 20px', borderRadius: 10, fontSize: 13, fontWeight: 600, boxShadow: '0 4px 16px rgba(0,0,0,0.2)' }}>
          {toast.type === 'error' ? '⚠️' : '✅'} {toast.msg}
        </div>
      )}

      <div style={{ marginLeft, flex: 1, padding }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>Report Templates</h1>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Configure activity categories and default items per role</p>
          </div>
          <button onClick={startCreate} style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            + New Template
          </button>
        </div>

        {/* Info banner */}
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: '14px 18px', marginBottom: 20, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 20 }}>💡</span>
          <div style={{ fontSize: 13, color: '#1d4ed8', lineHeight: 1.6 }}>
            <strong>How templates work:</strong> When a staff member creates a new weekly report, the system automatically loads the template matching their role — pre-filling activity categories and suggested items. Templates save time and ensure consistent reporting across departments.
          </div>
        </div>

        {/* ── Create/Edit Form ── */}
        {showForm && (
          <div style={{ background: 'white', borderRadius: 14, padding: 28, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1e293b' }}>{editingId ? '✏️ Edit Template' : '+ New Template'}</h2>
              <button onClick={() => setShowForm(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: 7, padding: '6px 14px', fontSize: 12, cursor: 'pointer', color: '#64748b' }}>✕ Cancel</button>
            </div>

            {/* Basic info */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 14, marginBottom: 20 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>Template Name *</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={inp} placeholder="e.g. Lecturer Template" />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>For Role *</label>
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} style={inp}>
                  {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>Set as Default</label>
                <div onClick={() => setForm({ ...form, is_default: !form.is_default })}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '9px 0' }}>
                  <div style={{ width: 40, height: 22, borderRadius: 99, background: form.is_default ? '#16a34a' : '#e2e8f0', position: 'relative', transition: 'background 0.2s' }}>
                    <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'white', position: 'absolute', top: 3, left: form.is_default ? 21 : 3, transition: 'left 0.2s' }} />
                  </div>
                  <span style={{ fontSize: 13, color: form.is_default ? '#16a34a' : '#94a3b8', fontWeight: 600 }}>{form.is_default ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5, textTransform: 'uppercase' }}>Description</label>
              <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={inp} placeholder="Brief description of this template" />
            </div>

            {/* Categories */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 10, textTransform: 'uppercase' }}>Activity Categories *</label>

              {/* Suggested */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {SUGGESTED_CATEGORIES.map(cat => (
                  <button key={cat} onClick={() => { if (!form.categories.includes(cat)) setForm({ ...form, categories: [...form.categories, cat] }) }}
                    style={{
                      padding: '4px 12px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
                      background: form.categories.includes(cat) ? '#1e3a5f' : '#f1f5f9',
                      color: form.categories.includes(cat) ? 'white' : '#475569',
                      border: 'none', fontWeight: 500
                    }}>{form.categories.includes(cat) ? '✓ ' : '+ '}{cat}</button>
                ))}
              </div>

              {/* Custom */}
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={newCategory} onChange={e => setNewCategory(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addCategory()}
                  style={{ ...inp, flex: 1 }} placeholder="Add custom category..." />
                <button onClick={addCategory} style={{ padding: '9px 16px', background: '#1e3a5f', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Add</button>
              </div>

              {/* Selected */}
              {form.categories.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {form.categories.map(cat => (
                    <div key={cat} style={{ background: '#1e3a5f', color: 'white', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {cat}
                      <span onClick={() => removeCategory(cat)} style={{ cursor: 'pointer', opacity: 0.7, fontSize: 11 }}>✕</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Default Items */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 10, textTransform: 'uppercase' }}>
                Pre-filled Activity Items <span style={{ fontWeight: 400, textTransform: 'none' }}>(optional — saves time for staff)</span>
              </label>

              {form.default_items.length > 0 && (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 10 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      {['Category', 'Activity Title', 'Hrs', 'Qty', ''].map(h => (
                        <th key={h} style={{ padding: '7px 10px', textAlign: 'left', color: '#64748b', fontWeight: 600, fontSize: 10, textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {form.default_items.map((item, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '7px 10px', color: '#1e293b' }}>{item.category}</td>
                        <td style={{ padding: '7px 10px', color: '#475569' }}>{item.activity_title}</td>
                        <td style={{ padding: '7px 10px', color: '#475569' }}>{item.hours}h</td>
                        <td style={{ padding: '7px 10px', color: '#475569' }}>{item.quantity}</td>
                        <td style={{ padding: '7px 10px' }}>
                          <button onClick={() => removeDefaultItem(i)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 5, width: 24, height: 24, cursor: 'pointer', fontSize: 12 }}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 80px 60px auto', gap: 8, alignItems: 'end' }}>
                <div>
                  <label style={{ fontSize: 10, color: '#94a3b8', display: 'block', marginBottom: 3 }}>CATEGORY</label>
                  <select value={newItem.category} onChange={e => setNewItem({ ...newItem, category: e.target.value })} style={{ ...inp, padding: '8px 10px' }}>
                    <option value="">Select...</option>
                    {form.categories.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 10, color: '#94a3b8', display: 'block', marginBottom: 3 }}>ACTIVITY TITLE</label>
                  <input value={newItem.activity_title} onChange={e => setNewItem({ ...newItem, activity_title: e.target.value })} style={{ ...inp, padding: '8px 10px' }} placeholder="e.g. Lecture delivery" />
                </div>
                <div>
                  <label style={{ fontSize: 10, color: '#94a3b8', display: 'block', marginBottom: 3 }}>HOURS</label>
                  <input type="number" value={newItem.hours} onChange={e => setNewItem({ ...newItem, hours: parseFloat(e.target.value) || 1 })} style={{ ...inp, padding: '8px 10px' }} min="0.5" step="0.5" />
                </div>
                <div>
                  <label style={{ fontSize: 10, color: '#94a3b8', display: 'block', marginBottom: 3 }}>QTY</label>
                  <input type="number" value={newItem.quantity} onChange={e => setNewItem({ ...newItem, quantity: parseInt(e.target.value) || 1 })} style={{ ...inp, padding: '8px 10px' }} min="1" />
                </div>
                <button onClick={addDefaultItem} style={{ padding: '8px 14px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  + Add
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
              <button onClick={saveTemplate} disabled={saving} style={{ padding: '10px 24px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Saving...' : editingId ? '💾 Update Template' : '💾 Create Template'}
              </button>
              <button onClick={() => setShowForm(false)} style={{ padding: '10px 20px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: 9, fontSize: 14, cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        )}

        {/* ── Template List ── */}
        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: 60 }}>Loading...</div>
        ) : templates.length === 0 ? (
          <div style={{ background: 'white', borderRadius: 14, padding: 48, textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <div style={{ fontWeight: 700, color: '#64748b', marginBottom: 6 }}>No templates yet</div>
            <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 16 }}>Create your first template to get started</div>
            <button onClick={startCreate} style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', color: 'white', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Create Template</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {templates.map(t => {
              const rc = ROLE_COLORS[t.role] || ROLE_COLORS.all
              return (
                <div key={t.id} style={{ background: 'white', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.07)', overflow: 'hidden' }}>
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', cursor: 'pointer' }}
                    onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📋</div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 700, color: '#1e293b', fontSize: 14 }}>{t.name}</span>
                          {t.is_default && <span style={{ background: '#fef9c3', color: '#a16207', padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700 }}>DEFAULT</span>}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{t.description || 'No description'}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ ...rc, padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600 }}>{ROLE_LABELS[t.role]}</span>
                      <span style={{ color: '#64748b', fontSize: 12 }}>{t.categories.length} categories</span>
                      <span style={{ color: '#94a3b8' }}>{expandedId === t.id ? '▲' : '▼'}</span>
                    </div>
                  </div>

                  {/* Expanded */}
                  {expandedId === t.id && (
                    <div style={{ padding: '0 20px 20px', borderTop: '1px solid #f1f5f9' }}>
                      <div style={{ paddingTop: 16, marginBottom: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>Categories</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {t.categories.map(cat => (
                            <span key={cat} style={{ background: '#f1f5f9', color: '#475569', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>{cat}</span>
                          ))}
                        </div>
                      </div>
                      {t.default_items.length > 0 && (
                        <div style={{ marginBottom: 14 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>Pre-filled Items ({t.default_items.length})</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {t.default_items.map((item, i) => (
                              <div key={i} style={{ background: '#f8fafc', borderRadius: 8, padding: '8px 12px', display: 'flex', gap: 12, fontSize: 12 }}>
                                <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>{item.category}</span>
                                <span style={{ color: '#1e293b', fontWeight: 500 }}>{item.activity_title}</span>
                                <span style={{ color: '#64748b', marginLeft: 'auto' }}>{item.hours}h × {item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => startEdit(t)} style={{ padding: '7px 16px', background: '#eff6ff', color: '#1d4ed8', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>✏️ Edit</button>
                        <button onClick={() => deleteTemplate(t.id)} style={{ padding: '7px 16px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>🗑️ Delete</button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
