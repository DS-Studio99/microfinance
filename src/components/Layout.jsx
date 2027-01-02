import React, { useState, lazy, Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
const AiAssistant = lazy(() => import('./AiAssistant'))
import BrandEmblem from './BrandEmblem'
import { MdMenu } from 'react-icons/md'

/**
 * App shell — navy glass topbar matching the sidebar/splash identity.
 * Same structure/behavior as before (drawer toggle, content offset).
 * Spacing is inline style: the unlayered global reset in index.css
 * silently kills Tailwind padding/margin utilities.
 */
const Layout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [menuHovered, setMenuHovered] = useState(false)

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen)
  const closeSidebar = () => setIsSidebarOpen(false)

  return (
    <div style={{ minHeight: '100dvh', background: '#eef2f6', position: 'relative' }}>
      {/* ── Top App Bar ── */}
      <header
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, height: 62,
          boxSizing: 'border-box',
          background: 'linear-gradient(90deg, rgba(8,20,38,0.97), rgba(11,28,52,0.97))',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: '1px solid rgba(148,197,184,0.16)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 14px', zIndex: 40,
          boxShadow: '0 10px 30px rgba(4,14,30,0.28)',
        }}
      >
        {/* gold hairline under topbar */}
        <div aria-hidden="true" style={{
          position: 'absolute', left: 0, right: 0, bottom: -1, height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(245,208,138,0.4), rgba(52,211,153,0.45), transparent)',
          pointerEvents: 'none',
        }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
          <button
            id="sidebar-toggle-btn"
            type="button"
            aria-label={isSidebarOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            aria-expanded={isSidebarOpen}
            onClick={toggleSidebar}
            onMouseEnter={() => setMenuHovered(true)}
            onMouseLeave={() => setMenuHovered(false)}
            style={{
              width: 42, height: 42, borderRadius: 12, flexShrink: 0,
              border: `1px solid ${menuHovered ? 'rgba(52,211,153,0.5)' : 'rgba(148,197,184,0.2)'}`,
              background: menuHovered ? 'rgba(16,185,129,0.16)' : 'rgba(148,197,184,0.07)',
              color: menuHovered ? '#6ee7b7' : '#e2e8f0',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', transition: 'all 0.2s ease',
            }}
          >
            <MdMenu style={{ fontSize: 22 }} />
          </button>

          <BrandEmblem size={36} variant="topbar" />

          <div style={{ minWidth: 0 }}>
            <p style={{
              fontSize: 15, fontWeight: 800, lineHeight: 1.2, color: '#f8fafc',
              fontFamily: "'Inter', sans-serif", letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
            }}>
              SM <span style={{ color: '#34d399' }}>BRAC</span> PANEL
            </p>
            <p style={{
              fontSize: 11, marginTop: 2, lineHeight: 1.3,
              color: 'rgba(148,197,184,0.8)', fontWeight: 500,
              fontFamily: "'Hind Siliguri', sans-serif",
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>
              মাইক্রোফাইন্যান্স ব্যবস্থাপনা
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Right side icons or profile can go here */}
        </div>
      </header>

      {/* ── Sidebar Overlay & Drawer ── */}
      <Navbar isOpen={isSidebarOpen} onClose={closeSidebar} />

      {/* ── Main Content Area ── */}
      <main
        style={{
          flex: 1,
          paddingTop: 62, // Top bar height
          minHeight: '100dvh',
          boxSizing: 'border-box',
        }}
      >
        <div style={{
          padding: '18px 16px 28px',
          maxWidth: 1200, margin: '0 auto',
          boxSizing: 'border-box',
        }}>
          <Outlet />
        </div>
      </main>

      {/* ── AI সহকারী FAB ── */}
      <Suspense fallback={null}><AiAssistant /></Suspense>
    </div>
  )
}

export default Layout
