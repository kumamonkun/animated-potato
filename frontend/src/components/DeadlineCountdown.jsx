import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function DeadlineCountdown({ compact = false }) {
  const [status, setStatus] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    fetchStatus()
    const interval = setInterval(fetchStatus, 60000) // refresh every minute
    return () => clearInterval(interval)
  }, [])

  function fetchStatus() {
    api.get('/deadlines/my-status').then(res => setStatus(res.data)).catch(() => {})
  }

  if (!status) return null

  // ── Colour logic ──
  const getColors = () => {
    if (status.has_submitted_this_week) return { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a', icon: '✅' }
    if (status.is_overdue)              return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', icon: '🚨' }
    if (status.is_urgent)               return { bg: '#fff7ed', border: '#fed7aa', text: '#c2410c', icon: '⚠️' }
    return                                     { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8', icon: '📅' }
  }

  const { bg, border, text, icon } = getColors()

  const formatTimeLeft = () => {
    if (status.has_submitted_this_week) return 'Submitted ✓'
    if (status.is_overdue) return 'Overdue!'
    if (status.days_left > 1) return `${status.days_left} days left`
    if (status.hours_left > 0) return `${status.hours_left}h ${status.minutes_left}m left`
    return `${status.minutes_left}m left`
  }

  // ── Compact mode (for sidebar or small widget) ──
  if (compact) {
    return (
      <div style={{
        margin: '8px 16px', padding: '8px 12px',
        background: bg, border: `1px solid ${border}`,
        borderRadius: 8, fontSize: 11
      }}>
        <div style={{ color: text, fontWeight: 700 }}>{icon} {formatTimeLeft()}</div>
        <div style={{ color: text, opacity: 0.75, marginTop: 2 }}>
          Due: {status.deadline_label}
        </div>
      </div>
    )
  }

  // ── Full banner mode ──
  return (
    <div style={{
      background: bg, border: `1.5px solid ${border}`,
      borderRadius: 12, padding: '14px 18px', marginBottom: 20,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexWrap: 'wrap', gap: 10
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 24 }}>{icon}</span>
        <div>
          <div style={{ fontWeight: 700, color: text, fontSize: 14 }}>
            {status.has_submitted_this_week
              ? 'This week\'s report is submitted ✓'
              : status.is_overdue
              ? 'Submission deadline has passed!'
              : status.is_urgent
              ? `Deadline approaching — ${formatTimeLeft()}`
              : `Next submission deadline: ${formatTimeLeft()}`}
          </div>
          <div style={{ color: text, fontSize: 12, opacity: 0.8, marginTop: 2 }}>
            {status.has_submitted_this_week
              ? `Week ${status.week_start} → ${status.week_end} • Status: ${status.report_status}`
              : `Due every ${status.deadline_label} • Week: ${status.week_start} → ${status.week_end}`}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {/* Countdown pills */}
        {!status.has_submitted_this_week && !status.is_overdue && (
          <div style={{ display: 'flex', gap: 6 }}>
            {status.days_left > 0 && (
              <div style={{ background: text, color: 'white', borderRadius: 8, padding: '6px 12px', textAlign: 'center', minWidth: 48 }}>
                <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1 }}>{status.days_left}</div>
                <div style={{ fontSize: 9, opacity: 0.8, textTransform: 'uppercase' }}>days</div>
              </div>
            )}
            <div style={{ background: text, color: 'white', borderRadius: 8, padding: '6px 12px', textAlign: 'center', minWidth: 48 }}>
              <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1 }}>{status.hours_left % 24}</div>
              <div style={{ fontSize: 9, opacity: 0.8, textTransform: 'uppercase' }}>hrs</div>
            </div>
            <div style={{ background: text, color: 'white', borderRadius: 8, padding: '6px 12px', textAlign: 'center', minWidth: 48 }}>
              <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1 }}>{status.minutes_left}</div>
              <div style={{ fontSize: 9, opacity: 0.8, textTransform: 'uppercase' }}>min</div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        {!status.has_submitted_this_week && (
          <button onClick={() => navigate(status.report_id ? `/report/edit/${status.report_id}` : '/report/new')}
            style={{
              padding: '8px 16px', background: text, color: 'white',
              border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
              cursor: 'pointer', whiteSpace: 'nowrap'
            }}>
            {status.is_draft ? '✏️ Complete Draft' : '📝 Submit Now'}
          </button>
        )}
        {status.has_submitted_this_week && (
          <button onClick={() => navigate(`/reports/${status.report_id}`)}
            style={{
              padding: '8px 16px', background: '#16a34a', color: 'white',
              border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer'
            }}>
            View Report →
          </button>
        )}
      </div>
    </div>
  )
}
