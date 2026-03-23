/**
 * Returns responsive layout values based on screen size.
 * Usage:
 *   const { marginLeft, padding, cols } = useLayout()
 */
import { useIsMobile, useIsTablet } from './useMediaQuery'

export function useLayout() {
  const isMobile = useIsMobile()
  const isTablet = useIsTablet()
  return {
    isMobile,
    isTablet,
    marginLeft: isMobile ? 0 : isTablet ? 64 : 240,
    padding: isMobile ? '64px 16px 24px' : '32px',
    cols: (desktop, tablet, mobile) => isMobile ? (mobile || 1) : isTablet ? (tablet || desktop) : desktop,
    gap: isMobile ? 12 : 16,
  }
}
