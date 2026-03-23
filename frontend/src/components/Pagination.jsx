export default function Pagination({ page, totalPages, onPageChange, totalItems, pageSize, label = 'items' }) {
  if (totalPages <= 1) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)

  // Build page number list with ellipsis
  const pages = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push('...')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i)
    if (page < totalPages - 2) pages.push('...')
    pages.push(totalPages)
  }

  const btn = (content, onClick, active = false, disabled = false) => (
    <button
      key={content}
      onClick={onClick}
      disabled={disabled}
      style={{
        width: content === '...' ? 32 : 36,
        height: 36,
        borderRadius: 8,
        border: active ? 'none' : '1.5px solid #e2e8f0',
        background: active ? 'linear-gradient(135deg,#1e3a5f,#2d6a9f)' : disabled ? '#f8fafc' : 'white',
        color: active ? 'white' : disabled ? '#cbd5e1' : '#475569',
        fontSize: 13,
        fontWeight: active ? 700 : 500,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontFamily: 'inherit',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'all 0.15s'
      }}
      onMouseEnter={e => { if (!active && !disabled) e.currentTarget.style.borderColor = '#2d6a9f' }}
      onMouseLeave={e => { if (!active && !disabled) e.currentTarget.style.borderColor = '#e2e8f0' }}
    >
      {content}
    </button>
  )

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, flexWrap: 'wrap', gap: 10 }}>
      {/* Info */}
      <span style={{ fontSize: 13, color: '#64748b' }}>
        Showing <strong style={{ color: '#1e293b' }}>{start}–{end}</strong> of <strong style={{ color: '#1e293b' }}>{totalItems}</strong> {label}
      </span>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        {btn('←', () => onPageChange(page - 1), false, page === 1)}
        {pages.map((p, i) =>
          p === '...'
            ? <span key={`ellipsis-${i}`} style={{ width: 32, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>…</span>
            : btn(p, () => onPageChange(p), p === page)
        )}
        {btn('→', () => onPageChange(page + 1), false, page === totalPages)}
      </div>
    </div>
  )
}
