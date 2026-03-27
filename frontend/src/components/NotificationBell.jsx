import { useEffect, useState, useRef } from 'react'
import api from '../api'

export default function NotificationBell() {
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const ref = useRef(null)

  useEffect(() => {
    fetchCount()
    const interval = setInterval(fetchCount, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function fetchCount() {
    api.get('/notifications/unread-count').then(res => setCount(res.data.count)).catch(() => {})
  }

  function toggleOpen() {
    if (!open) {
      api.get('/notifications/').then(res => setNotifications(res.data)).catch(() => {})
    }
    setOpen(!open)
  }

  async function markAllRead() {
    await api.patch('/notifications/mark-all-read')
    setCount(0)
    setNotifications(notifications.map(n => ({ ...n, read: true })))
  }

  async function markRead(id) {
    await api.patch(`/notifications/${id}/read`)
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n))
    setCount(c => Math.max(0, c - 1))
  }

  const typeColors = {
    success: '#16a34a', error: '#dc2626', warning: '#d97706', info: '#2563eb'
  }
  const typeBg = {
    success: '#dcfce7', error: '#fee2e2', warning: '#fef9c3', info: '#eff6ff'
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <div onClick={toggleOpen} style={{
        width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', position: 'relative', transition: 'background 0.15s'
      }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.18)'}
        onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}>
        <span style={{ fontSize: 18 }}>🔔</span>
        {count > 0 && (
          <div style={{
            position: 'absolute', top: 2, right: 2, width: 16, height: 16,
            background: '#ef4444', borderRadius: '50%', fontSize: 9, fontWeight: 800,
            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px solid #1e3a5f'
          }}>{count > 9 ? '9+' : count}</div>
        )}
      </div>

      {open && (
        <div style={{
          position: 'fixed', bottom: 60, left: 250, width: 340,
          background: 'white', borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
          zIndex: 9999, overflow: 'hidden', border: '1px solid #e2e8f0'
        }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, color: '#1e293b', fontSize: 14 }}>Notifications</span>
            {count > 0 && (
              <button onClick={markAllRead} style={{
                background: 'none', border: 'none', color: '#2563eb', fontSize: 12,
                fontWeight: 600, cursor: 'pointer'
              }}>Mark all read</button>
            )}
          </div>
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: '32px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🔕</div>
                No notifications yet
              </div>
            ) : notifications.map(n => (
              <div key={n.id} onClick={() => !n.read && markRead(n.id)}
                style={{
                  padding: '12px 16px', borderBottom: '1px solid #f8fafc',
                  background: n.read ? 'white' : typeBg[n.type] || '#f8fafc',
                  cursor: n.read ? 'default' : 'pointer', transition: 'background 0.15s'
                }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%', marginTop: 5, flexShrink: 0,
                    background: n.read ? '#e2e8f0' : (typeColors[n.type] || '#2563eb')
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b', marginBottom: 2 }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.5 }}>{n.message}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                      {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
