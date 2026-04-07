import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  {
    to: '/focus',
    label: 'Focus',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <circle cx="11" cy="11" r="8"/>
        <path d="M11 7v4l3 2"/>
      </svg>
    ),
  },
  {
    to: '/events',
    label: 'Event',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="5" width="14" height="13" rx="1.5"/>
        <line x1="4" y1="9" x2="18" y2="9"/>
        <line x1="8" y1="3" x2="8" y2="7"/>
        <line x1="14" y1="3" x2="14" y2="7"/>
        <line x1="7" y1="13" x2="10" y2="13"/>
        <line x1="7" y1="16" x2="12" y2="16"/>
      </svg>
    ),
  },
  {
    to: '/review',
    label: 'Review',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3,16 7,10 11,13 15,7 19,9"/>
        <line x1="3" y1="19" x2="19" y2="19"/>
      </svg>
    ),
  },
  {
    to: '/settings',
    label: 'Setting',
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="3"/>
        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
      </svg>
    ),
  },
]

export default function Layout() {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <nav style={{
        width: 80,
        background: '#fffffffd',
        borderRight: '2px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 28,
        gap: 8,
        flexShrink: 0,
      }}>
        <div style={{
          fontFamily: 'var(--font-sketch)',
          fontWeight: 700,
          fontSize: 27,
          marginBottom: 20,
          letterSpacing: 0.5,
          color: 'var(--text)',
          textAlign: 'center',
          lineHeight: 1.2,
          userSelect: 'none',
        }}>
          Time<br />Tool
        </div>
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            style={({ isActive }) => ({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '10px 8px',
              borderRadius: 6,
              textDecoration: 'none',
              color: isActive ? 'white' : 'var(--text)',
              background: isActive ? 'var(--text)' : 'transparent',
              width: 60,
              fontSize: 18,
              fontFamily: 'var(--font-sketch)',
              transition: 'background 150ms',
            })}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Main */}
      <main style={{ flex: 1, overflow: 'auto', padding: 32 }}>
        <Outlet />
      </main>
    </div>
  )
}
