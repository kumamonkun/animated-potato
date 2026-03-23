import { useIsMobile, useIsTablet } from '../hooks/useMediaQuery'

export default function PageLayout({ children, title, subtitle, action }) {
  const isMobile = useIsMobile()
  const isTablet = useIsTablet()

  const marginLeft = isMobile ? 0 : isTablet ? 64 : 240
  const padding = isMobile ? '64px 16px 24px' : '32px'

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#f1f5f9' }}>
      <div style={{ marginLeft, flex: 1, padding, transition: 'margin-left 0.25s' }}>
        {(title || action) && (
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center',
            marginBottom: 24, flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 12 : 0
          }}>
            <div>
              {title && <h1 style={{ margin: 0, fontSize: isMobile ? 18 : 22, fontWeight: 700, color: '#1e293b' }}>{title}</h1>}
              {subtitle && <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>{subtitle}</p>}
            </div>
            {action && <div>{action}</div>}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
