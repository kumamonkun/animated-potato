import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import NotificationBell from './NotificationBell'
import { useIsMobile, useIsTablet } from '../hooks/useMediaQuery'

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useIsMobile()
  const isTablet = useIsTablet()
  const [mobileOpen, setMobileOpen] = useState(false)

  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const initials = user.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?'

  const isHOD = user.role === 'hod'
  const isHR = user.role === 'hr' || user.role === 'admin'

  // Close drawer on route change
  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  const staffNav = [
    { icon: '🏠', label: 'Dashboard', path: '/dashboard' },
    { icon: '📝', label: 'New Report', path: '/report/new' },
    { icon: '📁', label: 'My Reports', path: '/reports' },
    { icon: '📈', label: 'KPI', path: '/kpi' },
    { icon: '⏰', label: 'Deadlines', path: '/deadlines' },
    { icon: '👤', label: 'Profile', path: '/profile' },
  ]

  const hodNav = [
    { icon: '✅', label: 'Approvals', path: '/approvals' },
    { icon: '📋', label: 'Monthly Reports', path: '/monthly' },
    { icon: '📈', label: 'KPI', path: '/kpi' },
    { icon: '⏰', label: 'Deadlines', path: '/deadlines' },
    { icon: '👤', label: 'Profile', path: '/profile' },
  ]

  const hrNav = [
    { icon: '📊', label: 'HR Dashboard', path: '/hr' },
    { icon: '✅', label: 'Approvals', path: '/approvals' },
    { icon: '📋', label: 'Monthly Reports', path: '/monthly' },
    { icon: '📈', label: 'KPI', path: '/kpi' },
    { icon: '⏰', label: 'Deadlines', path: '/deadlines' },
    { icon: '📧', label: 'Email', path: '/email-settings' },
    { icon: '📋', label: 'Templates', path: '/templates' },
    { icon: '🔍', label: 'Audit Trail', path: '/audit' },
    { icon: '👥', label: 'Users', path: '/users' },
    { icon: '👤', label: 'Profile', path: '/profile' },
  ]

  const navItems = isHR ? hrNav : isHOD ? hodNav : staffNav
  const collapsed = isTablet && !isMobile  // tablet = collapsed icons only

  function logout() {
    localStorage.clear()
    navigate('/login')
  }

  const sidebarWidth = isMobile ? 260 : collapsed ? 64 : 240

  const NavItem = ({ item }) => {
    const active = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path) && item.path.length > 1)
    return (
      <div
        onClick={() => navigate(item.path)}
        title={collapsed ? item.label : ''}
        style={{
          display: 'flex', alignItems: 'center',
          gap: collapsed ? 0 : 10,
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: collapsed ? '12px 0' : '10px 20px',
          color: active ? 'white' : 'rgba(255,255,255,0.6)',
          background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
          borderLeft: collapsed ? 'none' : active ? '3px solid #60a5fa' : '3px solid transparent',
          borderRight: collapsed && active ? '3px solid #60a5fa' : 'none',
          cursor: 'pointer', fontSize: collapsed ? 20 : 13.5,
          fontWeight: active ? 600 : 400, transition: 'all 0.15s',
          userSelect: 'none'
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}
      >
        <span style={{ fontSize: collapsed ? 18 : 15, width: collapsed ? 'auto' : 20, textAlign: 'center' }}>{item.icon}</span>
        {!collapsed && item.label}
      </div>
    )
  }

  const SidebarContent = () => (
    <div style={{
      width: sidebarWidth, background: 'linear-gradient(180deg, #1e3a5f 0%, #162d4a 100%)',
      display: 'flex', flexDirection: 'column', height: '100%',
      boxShadow: isMobile ? '4px 0 20px rgba(0,0,0,0.3)' : '2px 0 8px rgba(0,0,0,0.15)'
    }}>
      {/* Logo */}
      <div style={{
        padding: collapsed ? '20px 0' : '22px 20px 18px',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        display: 'flex', alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        gap: 10
      }}>
        {!collapsed ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, background: 'rgba(255,255,255,0.15)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white', fontSize: 13 }}>TC</div>
            <div>
              <div style={{ color: 'white', fontWeight: 700, fontSize: 13 }}>Triumphant</div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10 }}>College TCRS</div>
            </div>
          </div>
        ) : (
          <div style={{ width: 36, height: 36, background: 'rgba(255,255,255,0.15)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white', fontSize: 13 }}>TC</div>
        )}
        {isMobile && (
          <button onClick={() => setMobileOpen(false)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 7, color: 'white', width: 30, height: 30, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        )}
      </div>

      {/* Role badge */}
      {!collapsed && (
        <div style={{ padding: '10px 20px 4px' }}>
          <span style={{ background: 'rgba(96,165,250,0.18)', color: '#93c5fd', padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>{user.role}</span>
        </div>
      )}

      {/* Nav */}
      <div style={{ flex: 1, overflowY: 'auto', paddingTop: collapsed ? 8 : 4 }}>
        {navItems.map(item => <NavItem key={item.label} item={item} />)}
      </div>

      {/* Footer */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', padding: collapsed ? '12px 0' : '14px 20px' }}>
        {!collapsed && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>{initials}</div>
              <div style={{ overflow: 'hidden', flex: 1 }}>
                <div style={{ color: 'white', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.full_name}</div>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10 }}>{user.email}</div>
              </div>
              <NotificationBell />
            </div>
            <div onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.35)', fontSize: 12, cursor: 'pointer', padding: '4px 0', transition: 'color 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.35)'}>
              ↩ Sign out
            </div>
          </>
        )}
        {collapsed && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div title={user.full_name} style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: 11 }}>{initials}</div>
            <NotificationBell />
            <div onClick={logout} title="Sign out" style={{ fontSize: 18, cursor: 'pointer', opacity: 0.5 }}
              onMouseEnter={e => e.currentTarget.style.opacity = '1'}
              onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}>↩</div>
          </div>
        )}
      </div>
    </div>
  )

  // Mobile: hamburger button + overlay drawer
  if (isMobile) {
    return (
      <>
        {/* Hamburger button — fixed top left */}
        <button onClick={() => setMobileOpen(true)} style={{
          position: 'fixed', top: 12, left: 12, zIndex: 200,
          width: 42, height: 42, borderRadius: 10,
          background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)',
          border: 'none', cursor: 'pointer', color: 'white',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5
        }}>
          <div style={{ width: 18, height: 2, background: 'white', borderRadius: 2 }} />
          <div style={{ width: 18, height: 2, background: 'white', borderRadius: 2 }} />
          <div style={{ width: 18, height: 2, background: 'white', borderRadius: 2 }} />
        </button>

        {/* Overlay */}
        {mobileOpen && (
          <div onClick={() => setMobileOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 199 }} />
        )}

        {/* Drawer */}
        <div style={{
          position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 200,
          transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.25s ease'
        }}>
          <SidebarContent />
        </div>
      </>
    )
  }

  // Tablet: collapsed icon sidebar
  if (collapsed) {
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 10 }}>
        <SidebarContent />
      </div>
    )
  }

  // Desktop: full sidebar
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 10 }}>
      <SidebarContent />
    </div>
  )
}
