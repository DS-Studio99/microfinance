import React, { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import BrandEmblem from './BrandEmblem'
import {
  MdDashboard, MdPeople, MdGroups, MdLogout,
  MdClose, MdSettings, MdKeyboardArrowRight,
} from 'react-icons/md'

/**
 * Navigation sidebar — professional navy/emerald redesign matching the
 * splash/login identity. Same routes, labels, open/close and logout
 * behavior as before; visual layer only.
 * NOTE: all spacing is inline style — the unlayered global reset in
 * index.css silently kills Tailwind padding/margin utilities.
 */

const NAV_GROUPS = [
  {
    label: 'প্রধান মেনু',
    items: [
      { to: '/dashboard', icon: MdDashboard, label: 'ড্যাশবোর্ড', desc: 'Overview' },
      { to: '/members', icon: MdPeople, label: 'সকল সদস্য', desc: 'Members' },
      { to: '/vo-list', icon: MdGroups, label: 'ভিও তালিকা', desc: 'VO List' },
    ],
  },
  {
    label: 'সিস্টেম',
    items: [
      { to: '/settings', icon: MdSettings, label: 'সেটিংস', desc: 'Settings' },
    ],
  },
]

const FONT = "'Hind Siliguri', 'Inter', sans-serif"

const NavItem = ({ to, icon: Icon, label, desc, onClick, index, isOpen }) => {
  const [hovered, setHovered] = useState(false)

  return (
    <NavLink
      to={to}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="sidebar-nav-item"
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: 12,
        minHeight: 52,
        padding: '7px 12px 7px 10px',
        marginBottom: 6,
        borderRadius: 14,
        fontFamily: FONT,
        fontSize: 15, fontWeight: isActive ? 700 : 500,
        position: 'relative',
        textDecoration: 'none',
        color: isActive ? '#ffffff' : hovered ? '#e2e8f0' : 'rgba(203,213,225,0.78)',
        background: isActive
          ? 'linear-gradient(90deg, rgba(16,185,129,0.22), rgba(16,185,129,0.07) 70%, transparent)'
          : hovered
            ? 'rgba(148,197,184,0.07)'
            : 'transparent',
        border: isActive
          ? '1px solid rgba(52,211,153,0.28)'
          : '1px solid transparent',
        boxShadow: isActive
          ? 'inset 0 1px 0 rgba(255,255,255,0.06), 0 8px 22px rgba(2,12,24,0.35)'
          : 'none',
        transform: hovered && !isActive ? 'translateX(3px)' : 'translateX(0)',
        transition: 'background 0.25s ease, color 0.25s ease, border-color 0.25s ease, transform 0.25s ease',
        animation: isOpen ? `sidebarItemIn 0.45s cubic-bezier(0.22,1,0.36,1) ${0.06 + index * 0.055}s both` : 'none',
      })}
    >
      {({ isActive }) => (
        <>
          {/* left active indicator */}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute', left: -1, top: '22%', bottom: '22%', width: 3,
              borderRadius: 3,
              background: 'linear-gradient(180deg, #6ee7b7, #059669)',
              boxShadow: '0 0 10px rgba(52,211,153,0.65)',
              opacity: isActive ? 1 : 0,
              transition: 'opacity 0.25s ease',
            }}
          />
          {/* icon tile */}
          <span
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 38, height: 38, borderRadius: 11, flexShrink: 0,
              background: isActive
                ? 'linear-gradient(145deg, #10b981, #047857)'
                : hovered
                  ? 'rgba(52,211,153,0.14)'
                  : 'rgba(148,197,184,0.08)',
              border: isActive
                ? '1px solid rgba(110,231,183,0.45)'
                : '1px solid rgba(148,197,184,0.12)',
              boxShadow: isActive ? '0 6px 16px rgba(16,185,129,0.35)' : 'none',
              transition: 'all 0.25s ease',
            }}
          >
            <Icon
              style={{
                fontSize: 19,
                color: isActive ? '#ffffff' : hovered ? '#6ee7b7' : 'rgba(148,197,184,0.75)',
                transition: 'color 0.25s ease',
              }}
            />
          </span>

          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', lineHeight: 1.25 }}>{label}</span>
            <span
              style={{
                display: 'block', fontSize: 10, marginTop: 1,
                fontFamily: "'Inter', sans-serif", fontWeight: 600,
                letterSpacing: '0.14em', textTransform: 'uppercase',
                color: isActive ? 'rgba(110,231,183,0.85)' : 'rgba(148,163,184,0.45)',
              }}
            >
              {desc}
            </span>
          </span>

          <MdKeyboardArrowRight
            aria-hidden="true"
            style={{
              fontSize: 18, flexShrink: 0,
              color: isActive ? '#6ee7b7' : 'rgba(148,163,184,0.45)',
              opacity: isActive || hovered ? 1 : 0,
              transform: hovered ? 'translateX(2px)' : 'translateX(0)',
              transition: 'all 0.25s ease',
            }}
          />
        </>
      )}
    </NavLink>
  )
}

const Navbar = ({ isOpen, onClose }) => {
  const { signOut, user, role } = useAuthStore()
  const navigate = useNavigate()
  const [logoutHovered, setLogoutHovered] = useState(false)
  const [closeHovered, setCloseHovered] = useState(false)

  const handleLogout = async () => {
    onClose()
    await signOut()
    navigate('/login')
  }

  useEffect(() => {
    if (!isOpen) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  const email = user?.email || ''
  const initial = (email.trim()[0] || 'S').toUpperCase()
  const roleLabel = role === 'admin' ? 'অ্যাডমিন' : role === 'staff' ? 'স্টাফ' : 'ব্যবহারকারী'

  return (
    <>
      <style>{`
        @keyframes sidebarItemIn {
          from { opacity: 0; transform: translateX(-14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes sidebarPulseDot {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
        .sidebar-nav-scroll { scrollbar-width: thin; scrollbar-color: rgba(52,211,153,0.35) transparent; }
        .sidebar-nav-scroll::-webkit-scrollbar { width: 4px; }
        .sidebar-nav-scroll::-webkit-scrollbar-thumb { background: rgba(52,211,153,0.3); border-radius: 4px; }
        .sidebar-nav-scroll::-webkit-scrollbar-track { background: transparent; }
        .sidebar-nav-item:focus-visible, .sidebar-focusable:focus-visible {
          outline: 2px solid rgba(52,211,153,0.8); outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .sidebar-nav-item { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 45,
          background: 'rgba(3,10,22,0.62)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          opacity: isOpen ? 1 : 0,
          visibility: isOpen ? 'visible' : 'hidden',
          transition: 'opacity 0.35s ease, visibility 0.35s ease',
        }}
      />

      {/* Sidebar drawer */}
      <aside
        aria-label="প্রধান নেভিগেশন"
        aria-hidden={!isOpen}
        style={{
          width: 'min(84vw, 300px)',
          maxWidth: 300,
          boxSizing: 'border-box',
          background:
            'linear-gradient(180deg, #0a1628 0%, #0b1c34 46%, #081426 100%)',
          position: 'fixed', left: 0, top: 0, bottom: 0,
          height: '100dvh',
          zIndex: 50,
          display: 'flex', flexDirection: 'column',
          transform: isOpen ? 'translateX(0)' : 'translateX(-105%)',
          transition: 'transform 0.42s cubic-bezier(0.22,1,0.36,1)',
          boxShadow: isOpen
            ? '24px 0 70px rgba(2,10,24,0.55), 2px 0 18px rgba(16,185,129,0.08)'
            : 'none',
          borderRight: '1px solid rgba(148,197,184,0.14)',
          overflow: 'hidden',
          fontFamily: FONT,
        }}
      >
        {/* ambient glows */}
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', top: -90, right: -70, width: 220, height: 220,
            background: 'radial-gradient(circle, rgba(16,185,129,0.16), transparent 68%)',
            filter: 'blur(28px)',
          }} />
          <div style={{
            position: 'absolute', bottom: -70, left: -60, width: 200, height: 200,
            background: 'radial-gradient(circle, rgba(245,208,138,0.07), transparent 68%)',
            filter: 'blur(26px)',
          }} />
          {/* fine vertical hairline sheen */}
          <div style={{
            position: 'absolute', top: 0, bottom: 0, right: 0, width: 1,
            background: 'linear-gradient(180deg, transparent, rgba(245,208,138,0.35), rgba(52,211,153,0.35), transparent)',
          }} />
        </div>

        {/* Header */}
        <div style={{
          padding: '20px 18px 16px',
          display: 'flex', alignItems: 'center', gap: 12,
          position: 'relative', zIndex: 1,
        }}>
          <BrandEmblem size={46} variant="sidebar" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              fontSize: 15.5, fontWeight: 800, lineHeight: 1.2, color: '#f8fafc',
              fontFamily: "'Inter', sans-serif", letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
            }}>
              SM <span style={{ color: '#34d399' }}>BRAC</span> PANEL
            </p>
            <p style={{
              fontSize: 11.5, marginTop: 3, lineHeight: 1.3,
              color: 'rgba(148,197,184,0.75)', fontWeight: 500,
            }}>
              সদস্য · ঋণ · কিস্তি ব্যবস্থাপনা
            </p>
          </div>
          <button
            type="button"
            aria-label="মেনু বন্ধ করুন"
            onClick={onClose}
            onMouseEnter={() => setCloseHovered(true)}
            onMouseLeave={() => setCloseHovered(false)}
            className="sidebar-focusable"
            style={{
              width: 36, height: 36, borderRadius: 11, flexShrink: 0,
              border: `1px solid ${closeHovered ? 'rgba(52,211,153,0.45)' : 'rgba(148,197,184,0.18)'}`,
              background: closeHovered ? 'rgba(16,185,129,0.14)' : 'rgba(148,197,184,0.06)',
              color: closeHovered ? '#6ee7b7' : 'rgba(203,213,225,0.75)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', transition: 'all 0.2s ease',
            }}
          >
            <MdClose style={{ fontSize: 18 }} />
          </button>
        </div>

        {/* gold hairline */}
        <div aria-hidden="true" style={{
          height: 1, margin: '0 18px', position: 'relative', zIndex: 1,
          background: 'linear-gradient(90deg, transparent, rgba(245,208,138,0.45), rgba(52,211,153,0.4), transparent)',
        }} />

        {/* Navigation */}
        <nav
          className="sidebar-nav-scroll"
          style={{
            flex: 1, minHeight: 0, overflowY: 'auto',
            padding: '16px 14px 10px',
            position: 'relative', zIndex: 1,
          }}
        >
          {NAV_GROUPS.map((group, groupIndex) => (
            <div key={group.label} style={{ marginBottom: 14 }}>
              <p style={{
                fontSize: 12, fontWeight: 600, lineHeight: 1.3,
                color: 'rgba(148,197,184,0.55)',
                padding: '0 10px', marginBottom: 8,
              }}>
                {group.label}
              </p>
              {group.items.map((item, i) => (
                <NavItem
                  key={item.to}
                  {...item}
                  index={NAV_GROUPS.slice(0, groupIndex).reduce((n, g) => n + g.items.length, 0) + i}
                  isOpen={isOpen}
                  onClick={onClose}
                />
              ))}
            </div>
          ))}

          {/* system status */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 12px', marginTop: 2,
            borderRadius: 12,
            background: 'rgba(16,185,129,0.06)',
            border: '1px solid rgba(52,211,153,0.14)',
          }}>
            <span aria-hidden="true" style={{
              width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
              background: '#34d399',
              boxShadow: '0 0 9px rgba(52,211,153,0.8)',
              animation: 'sidebarPulseDot 2.2s ease-in-out infinite',
            }} />
            <span style={{ fontSize: 12, color: 'rgba(203,213,225,0.7)', fontWeight: 500, lineHeight: 1.3 }}>
              সিস্টেম সচল আছে
            </span>
            <span style={{
              marginLeft: 'auto', fontSize: 10.5, fontWeight: 600,
              fontFamily: "'Inter', sans-serif", letterSpacing: '0.08em',
              color: 'rgba(148,163,184,0.55)',
            }}>
              v2.0
            </span>
          </div>
        </nav>

        {/* User + logout footer */}
        <div style={{
          padding: '14px 14px calc(16px + env(safe-area-inset-bottom, 0px))',
          borderTop: '1px solid rgba(148,197,184,0.12)',
          background: 'rgba(4,12,26,0.45)',
          position: 'relative', zIndex: 1,
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 11,
            padding: '10px 12px', marginBottom: 10,
            borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(148,197,184,0.09), rgba(148,197,184,0.03))',
            border: '1px solid rgba(148,197,184,0.14)',
          }}>
            <span
              aria-hidden="true"
              style={{
                width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'linear-gradient(145deg, #10b981, #065f46)',
                border: '1px solid rgba(110,231,183,0.5)',
                boxShadow: '0 6px 16px rgba(16,185,129,0.3), inset 0 1px 0 rgba(255,255,255,0.25)',
                color: '#ffffff', fontSize: 16, fontWeight: 800,
                fontFamily: "'Inter', sans-serif",
              }}
            >
              {initial}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                fontSize: 13, fontWeight: 600, lineHeight: 1.3,
                color: 'rgba(226,232,240,0.92)',
                fontFamily: "'Inter', sans-serif",
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
                {email}
              </p>
              <span style={{
                display: 'inline-block', marginTop: 4,
                padding: '1px 8px', borderRadius: 999,
                fontSize: 11, fontWeight: 600, lineHeight: 1.5,
                color: '#6ee7b7',
                background: 'rgba(16,185,129,0.14)',
                border: '1px solid rgba(52,211,153,0.3)',
              }}>
                {roleLabel}
              </span>
            </div>
          </div>

          <button
            id="logout-btn"
            type="button"
            onClick={handleLogout}
            onMouseEnter={() => setLogoutHovered(true)}
            onMouseLeave={() => setLogoutHovered(false)}
            className="sidebar-focusable"
            style={{
              width: '100%', minHeight: 48,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '10px 16px',
              borderRadius: 13,
              border: `1px solid ${logoutHovered ? 'rgba(248,113,113,0.5)' : 'rgba(248,113,113,0.22)'}`,
              background: logoutHovered
                ? 'linear-gradient(135deg, rgba(239,68,68,0.22), rgba(185,28,28,0.14))'
                : 'rgba(239,68,68,0.07)',
              color: logoutHovered ? '#fca5a5' : 'rgba(252,165,165,0.85)',
              fontSize: 14.5, fontWeight: 700, fontFamily: FONT,
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              boxShadow: logoutHovered ? '0 8px 20px rgba(239,68,68,0.16)' : 'none',
            }}
          >
            <MdLogout style={{ fontSize: 18 }} />
            লগআউট করুন
          </button>

          <p style={{
            marginTop: 12, textAlign: 'center',
            fontSize: 10.5, lineHeight: 1.4,
            color: 'rgba(148,163,184,0.45)',
            fontFamily: "'Inter', sans-serif", letterSpacing: '0.1em',
          }}>
            © ২০২৭ SM BRAC PANEL
          </p>
        </div>
      </aside>
    </>
  )
}

export default Navbar
