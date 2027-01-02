import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useVOGroups } from '../hooks/useVOGroups'
import { supabase } from '../lib/supabase'
import { MdAdd, MdGroups, MdPeople, MdArrowForward, MdClose, MdDelete, MdSearch, MdEdit, MdCalendarToday, MdMoreVert, MdToggleOn, MdToggleOff } from 'react-icons/md'
import { useAuthStore, canEditRow, canDeleteRow } from '../store/authStore'
import BrandEmblem from '../components/BrandEmblem'
import toast from 'react-hot-toast'

/**
 * VO list — professional navy/emerald redesign matching Dashboard/Settings.
 * Visual layer only: queries, add/edit/delete/toggle, search filter,
 * routes, confirms and toasts are unchanged.
 *
 * Spacing is inline style throughout: the unlayered global reset in
 * index.css (`* { margin:0; padding:0 }`) silently kills Tailwind
 * padding/margin utilities. Scoped classes below only carry pseudo-state
 * rules (focus/hover) that inline styles cannot express.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0a1628'
const NAVY_2 = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const inputStyle = {
  width: '100%', height: 50, boxSizing: 'border-box',
  background: '#f8fafc', border: '1.5px solid #dbe5f0', borderRadius: 12,
  padding: '0 14px', fontSize: 14.5, color: '#0f172a',
  fontFamily: FONT, outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
}

const labelStyle = {
  display: 'block', fontSize: 13, fontWeight: 700, color: '#334155',
  fontFamily: FONT, marginBottom: 7, lineHeight: 1.4,
}

const primaryBtnStyle = (loading) => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
  minHeight: 50, boxSizing: 'border-box',
  background: 'linear-gradient(135deg,#10b981,#059669)',
  color: '#fff', border: 'none', borderRadius: 12,
  padding: '0 18px', fontSize: 14.5, fontWeight: 700,
  fontFamily: FONT, lineHeight: 1.4, whiteSpace: 'nowrap',
  cursor: loading ? 'not-allowed' : 'pointer',
  opacity: loading ? 0.75 : 1,
  boxShadow: '0 6px 16px rgba(5,150,105,0.28)',
  WebkitTapHighlightColor: 'transparent',
})

const ghostBtnStyle = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
  minHeight: 50, boxSizing: 'border-box',
  background: '#f8fafc', color: '#475569',
  border: '1.5px solid #e2e8f0', borderRadius: 12,
  padding: '0 18px', fontSize: 14.5, fontWeight: 700,
  fontFamily: FONT, lineHeight: 1.4, whiteSpace: 'nowrap',
  cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
}

const BANGLA_DAYS = ['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার']

function formatDateBangla(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr + 'T00:00:00')
  if (isNaN(d)) return null
  const day = BANGLA_DAYS[d.getDay()]
  // Format: DD/MM
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return { date: `${dd}/${mm}`, day, full: dateStr }
}

/* ── 3-dot Menu for VO Card ── */
const VOCardMenu = ({ onEdit, onDelete, onToggleDisable, isDisabled, allowEdit, allowDelete, open, setOpen }) => {
  const ref = useRef()

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [setOpen])

  const itemStyle = (color) => ({
    width: '100%', minHeight: 44, boxSizing: 'border-box',
    display: 'flex', alignItems: 'center', gap: 9,
    padding: '10px 14px', border: 'none', background: 'none',
    color, fontSize: 13.5, fontWeight: 600, fontFamily: FONT,
    cursor: 'pointer', textAlign: 'left',
  })

  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        type="button"
        aria-label="ভিও অপশন"
        aria-expanded={open}
        onClick={e => { e.stopPropagation(); setOpen(o => !o) }}
        style={{
          width: 36, height: 36, borderRadius: 10, boxSizing: 'border-box',
          background: open ? '#e8eff7' : '#f8fafc',
          border: `1px solid ${open ? '#c9d8ea' : '#e2e8f0'}`,
          cursor: 'pointer', padding: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: NAVY_2, transition: 'background 0.15s, border-color 0.15s',
          WebkitTapHighlightColor: 'transparent',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#e8eff7' }}
        onMouseLeave={e => { if (!open) e.currentTarget.style.background = '#f8fafc' }}
      >
        <MdMoreVert style={{ fontSize: 19 }} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 42, right: 0, zIndex: 300,
          background: '#fff', borderRadius: 14,
          boxShadow: '0 16px 40px rgba(10,22,40,0.18)',
          border: '1px solid #e2e8f0', overflow: 'hidden', minWidth: 168,
          animation: 'scaleUp 0.15s ease-out',
        }}>
          {/* Toggle Enable/Disable */}
          <button onClick={e => { e.stopPropagation(); setOpen(false); onToggleDisable() }} style={itemStyle(isDisabled ? EMERALD : '#b45309')}
            onMouseEnter={e => e.currentTarget.style.background = isDisabled ? '#ecfdf5' : '#fffbeb'}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}>
            {isDisabled ? <MdToggleOn style={{ fontSize: 20, flexShrink: 0 }} /> : <MdToggleOff style={{ fontSize: 20, flexShrink: 0 }} />}
            {isDisabled ? 'এনাবল করুন' : 'ডিসেবল করুন'}
          </button>
          {allowEdit && (
            <>
              <div style={{ height: 1, background: '#f1f5f9' }} />
              <button onClick={e => { e.stopPropagation(); setOpen(false); onEdit() }} style={itemStyle(NAVY_2)}
                onMouseEnter={e => e.currentTarget.style.background = '#eef4fb'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                <MdEdit style={{ fontSize: 17, flexShrink: 0 }} />সম্পাদনা
              </button>
            </>
          )}
          {allowDelete && (
            <>
              <div style={{ height: 1, background: '#f1f5f9' }} />
              <button onClick={e => { e.stopPropagation(); setOpen(false); onDelete() }} style={itemStyle('#dc2626')}
                onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                <MdDelete style={{ fontSize: 17, flexShrink: 0 }} />মুছে ফেলুন
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

const badgeStyle = (bg, border, color) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6,
  background: bg, border: `1px solid ${border}`, borderRadius: 999,
  padding: '4px 11px', fontSize: 12, fontWeight: 700, color,
  fontFamily: FONT, lineHeight: 1.45, minWidth: 0,
})

const VOCard = ({ vo, memberCount, onDelete, onEdit, onToggleDisable, onClick, idx, allowEdit, allowDelete }) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const kistiInfo = formatDateBangla(vo.next_kisti_date)
  const isDisabled = vo.is_disabled === true

  return (
    <div
      onClick={onClick}
      style={{
        background: '#fff',
        border: '1px solid #e6edf5', borderRadius: 18,
        cursor: 'pointer', position: 'relative', zIndex: menuOpen ? 20 : undefined,
        boxShadow: '0 2px 12px rgba(10,22,40,0.06)',
        transition: 'transform 0.22s, box-shadow 0.22s, border-color 0.22s',
        animation: `slideUp 0.4s ease-out ${idx * 0.06}s both`,
        opacity: isDisabled ? 0.65 : 1,
        minWidth: 0, boxSizing: 'border-box',
      }}
      onMouseEnter={e => { if (!isDisabled) { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 12px 28px rgba(10,22,40,0.13)'; e.currentTarget.style.borderColor = '#c9d8ea' } }}
      onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 2px 12px rgba(10,22,40,0.06)'; e.currentTarget.style.borderColor = '#e6edf5' }}
    >
      {/* top hairline */}
      <div aria-hidden="true" style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        borderRadius: '18px 18px 0 0',
        background: isDisabled
          ? 'linear-gradient(90deg,#94a3b8,#cbd5e1)'
          : `linear-gradient(90deg, ${NAVY_2}, ${EMERALD} 70%, ${GOLD})`,
      }} />

      <div style={{ padding: '16px 16px 14px' }}>
        {/* top row: number tile + title + menu */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14, flexShrink: 0,
            background: isDisabled
              ? 'linear-gradient(135deg,#64748b,#475569)'
              : `linear-gradient(135deg, ${NAVY}, ${NAVY_2} 60%, #0a3d3a 140%)`,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            boxShadow: isDisabled ? 'none' : '0 6px 16px rgba(10,22,40,0.25)',
          }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: GOLD, fontFamily: FONT, lineHeight: 1.2 }}>ভিও</span>
            <span style={{ fontSize: 19, fontWeight: 800, color: '#fff', lineHeight: 1.15 }}>
              {String(vo.vo_number).padStart(2, '0')}
            </span>
          </div>

          <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
            <h2 style={{
              fontSize: 17, fontWeight: 800, color: NAVY_2, fontFamily: FONT,
              lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap',
            }}>
              ভিও - {String(vo.vo_number).padStart(2, '0')}
              {isDisabled && (
                <span style={badgeStyle('#f1f5f9', '#e2e8f0', '#64748b')}>
                  ডিসেবল
                </span>
              )}
            </h2>
            {vo.vo_name && (
              <p style={{
                fontSize: 12.5, color: '#64748b', fontFamily: FONT, marginTop: 2, lineHeight: 1.45,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {vo.vo_name}
              </p>
            )}
          </div>

          <VOCardMenu onEdit={onEdit} onDelete={onDelete} onToggleDisable={onToggleDisable} isDisabled={isDisabled} allowEdit={allowEdit} allowDelete={allowDelete} open={menuOpen} setOpen={setMenuOpen} />
        </div>

        {/* Collection day & next kisti badges */}
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 13 }}>
          {vo.collection_day && (
            <span style={badgeStyle('#fdf8ec', '#ead9a8', '#8a6d2f')}>
              <MdCalendarToday style={{ fontSize: 14, flexShrink: 0 }} />
              {vo.collection_day}
            </span>
          )}
          {kistiInfo ? (
            <span style={badgeStyle('#ecfdf5', '#a7f3d0', '#047857')}>
              <MdCalendarToday style={{ fontSize: 14, flexShrink: 0 }} />
              পরবর্তী কিস্তি: {kistiInfo.date} ({kistiInfo.day})
            </span>
          ) : (
            <span style={{ ...badgeStyle('#f8fafc', '#e2e8f0', '#94a3b8'), borderStyle: 'dashed', fontWeight: 600 }}>
              <MdCalendarToday style={{ fontSize: 14, flexShrink: 0 }} />
              তারিখ সেট নেই
            </span>
          )}
        </div>

        {/* footer: member total right-aligned + details */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          marginTop: 14, paddingTop: 12,
          borderTop: '1px solid #eef2f7',
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: '#64748b', fontFamily: FONT }}>
            <MdPeople style={{ fontSize: 17, color: EMERALD }} />
            সদস্য সংখ্যা
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <span style={{ textAlign: 'right', lineHeight: 1.1 }}>
              <span style={{ fontSize: 20, fontWeight: 800, color: NAVY_2 }}>{memberCount}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', fontFamily: FONT, marginLeft: 4 }}>জন</span>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 12.5, fontWeight: 700, color: EMERALD, fontFamily: FONT }}>
              বিস্তারিত <MdArrowForward style={{ fontSize: 15 }} />
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}

/* ── Centered Modal Wrapper ── */
const CenteredModal = ({ onClose, children }) => (
  <div
    style={{
      position: 'fixed', inset: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(10,22,40,0.62)', backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)',
      padding: 14, boxSizing: 'border-box',
    }}
    onClick={e => { if (e.target === e.currentTarget) onClose() }}
  >
    <div style={{
      background: '#fff', width: '100%', maxWidth: 420,
      maxHeight: 'calc(100dvh - 28px)', overflowY: 'auto',
      borderRadius: 20,
      animation: 'slideUp 0.3s cubic-bezier(0.22,1,0.36,1)',
      boxShadow: '0 24px 60px rgba(10,22,40,0.35)',
      boxSizing: 'border-box',
    }}>
      {children}
    </div>
  </div>
)

const ModalHeader = ({ icon, title, onClose }) => (
  <div style={{
    position: 'relative', overflow: 'hidden',
    background: `linear-gradient(120deg, ${NAVY} 0%, ${NAVY_2} 60%, #0a2e2a 135%)`,
    padding: '16px 18px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
  }}>
    <div aria-hidden="true" style={{
      position: 'absolute', left: 0, right: 0, bottom: 0, height: 1,
      background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
    }} />
    <h2 style={{ fontSize: 16.5, fontWeight: 800, color: '#fff', fontFamily: FONT, display: 'flex', alignItems: 'center', gap: 10, lineHeight: 1.35, minWidth: 0 }}>
      <span style={{
        width: 38, height: 38, borderRadius: 11, flexShrink: 0,
        background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(52,211,153,0.35)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {icon}
      </span>
      {title}
    </h2>
    <button
      type="button"
      aria-label="বন্ধ করুন"
      onClick={onClose}
      style={{
        width: 36, height: 36, borderRadius: 10, flexShrink: 0, padding: 0,
        border: '1px solid rgba(255,255,255,0.16)',
        background: 'rgba(255,255,255,0.1)', color: '#fff', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'background 0.15s', WebkitTapHighlightColor: 'transparent',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.22)'}
      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
    >
      <MdClose style={{ fontSize: 18 }} />
    </button>
  </div>
)

const VOListPage = () => {
  const navigate = useNavigate()
  const { voGroups, loading, addVOGroup, updateVOGroup, deleteVOGroup, toggleVODisabled } = useVOGroups()
  const authState = useAuthStore()
  const [memberCounts, setMemberCounts] = useState({})

  const [showAddModal, setShowAddModal] = useState(false)
  const [newVO, setNewVO] = useState({ vo_number: '', vo_name: '', collection_day_week: '১ম', collection_day_name: 'রবিবার' })
  const [addLoading, setAddLoading] = useState(false)

  const [showEditModal, setShowEditModal] = useState(false)
  const [editingVO, setEditingVO] = useState(null)
  const [editLoading, setEditLoading] = useState(false)

  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchCounts = async () => {
      if (voGroups.length === 0) return
      const { data } = await supabase.from('members').select('vo_number')
      if (data) {
        const counts = {}
        data.forEach(m => { counts[m.vo_number] = (counts[m.vo_number] || 0) + 1 })
        setMemberCounts(counts)
      }
    }
    fetchCounts()
  }, [voGroups])

  const filteredGroups = voGroups.filter(vo =>
    !search || String(vo.vo_number).includes(search) || vo.vo_name?.toLowerCase().includes(search.toLowerCase())
  )

  const totalMembers = Object.values(memberCounts).reduce((sum, n) => sum + n, 0)

  const handleAddVO = async (e) => {
    e.preventDefault()
    if (!newVO.vo_number) { toast.error('ভিও নম্বর প্রবেশ করুন'); return }
    setAddLoading(true)
    const collection_day = `${newVO.collection_day_week} ${newVO.collection_day_name}`
    const { error } = await addVOGroup({ vo_number: parseInt(newVO.vo_number), vo_name: newVO.vo_name || null, collection_day })
    setAddLoading(false)
    if (!error) { setNewVO({ vo_number: '', vo_name: '', collection_day_week: '১ম', collection_day_name: 'রবিবার' }); setShowAddModal(false) }
  }

  const handleUpdateVO = async (e) => {
    e.preventDefault()
    if (!editingVO.vo_number) { toast.error('ভিও নম্বর প্রবেশ করুন'); return }
    setEditLoading(true)
    const collection_day = `${editingVO.collection_day_week} ${editingVO.collection_day_name}`
    const { error } = await updateVOGroup(editingVO.id, { vo_number: parseInt(editingVO.vo_number), vo_name: editingVO.vo_name || null, collection_day })
    setEditLoading(false)
    if (!error) { setEditingVO(null); setShowEditModal(false) }
  }

  return (
    <>
      <style>{`
        .vo-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }
        @media (min-width: 520px) { .vo-grid { grid-template-columns: 1fr 1fr; } }
        @media (min-width: 900px) { .vo-grid { grid-template-columns: 1fr 1fr 1fr; } }
        .vo-input:focus {
          border-color: #059669 !important;
          background: #fff !important;
          box-shadow: 0 0 0 3px rgba(5,150,105,0.14);
        }
        .vo-input::placeholder { color: #94a3b8; }
        .vo-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .vo-btn:active:not(:disabled) { transform: scale(0.985); }
        @media (prefers-reduced-motion: reduce) {
          .vo-rise { animation: none !important; }
        }
      `}</style>

      <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        {/* ── Header banner ── */}
        <div className="vo-rise" style={{
          position: 'relative', overflow: 'hidden',
          background: `linear-gradient(120deg, ${NAVY} 0%, ${NAVY_2} 55%, #0a2e2a 130%)`,
          borderRadius: 20, padding: 'clamp(16px,4vw,24px)',
          boxShadow: '0 14px 34px rgba(10,22,40,0.3)',
          boxSizing: 'border-box', minWidth: 0,
          animation: 'slideUp 0.4s ease-out both',
        }}>
          <div aria-hidden="true" style={{
            position: 'absolute', top: -60, right: -40, width: 220, height: 220, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none',
          }} />
          <div aria-hidden="true" style={{
            position: 'absolute', left: 0, right: 0, bottom: 0, height: 2,
            background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          }} />

          <div style={{
            position: 'relative', zIndex: 1,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexWrap: 'wrap', gap: 14, minWidth: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
              <BrandEmblem size={54} variant="topbar" />
              <div style={{ minWidth: 0 }}>
                <h1 style={{ fontSize: 'clamp(20px,5vw,24px)', fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.25 }}>
                  ভিও তালিকা
                </h1>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 3, lineHeight: 1.5 }}>
                  Village Organization গ্রুপসমূহ
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {[
                { label: 'মোট ভিও', value: voGroups.length },
                { label: 'মোট সদস্য', value: totalMembers },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: 14, padding: '9px 16px', textAlign: 'center', minWidth: 82,
                  boxSizing: 'border-box',
                }}>
                  <div style={{ fontSize: 21, fontWeight: 800, color: '#fff', lineHeight: 1.1 }}>
                    {loading ? '...' : value}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>{label}</div>
                </div>
              ))}
              <button id="add-vo-btn" type="button" onClick={() => setShowAddModal(true)} className="vo-btn" style={primaryBtnStyle(false)}>
                <MdAdd style={{ fontSize: 20 }} />নতুন ভিও
              </button>
            </div>
          </div>
        </div>

        {/* ── Search ── */}
        <div style={{
          background: '#fff', border: '1px solid #e6edf5', borderRadius: 18,
          boxShadow: '0 2px 12px rgba(10,22,40,0.05)',
          padding: 12, marginTop: 14, boxSizing: 'border-box',
        }}>
          <div style={{ position: 'relative' }}>
            <MdSearch style={{
              position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
              color: EMERALD, fontSize: 20, pointerEvents: 'none',
            }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="ভিও নম্বর বা নাম খুঁজুন..."
              aria-label="ভিও নম্বর বা নাম খুঁজুন"
              className="vo-input"
              style={{ ...inputStyle, paddingLeft: 44 }}
            />
          </div>
        </div>

        {/* ── Section heading ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 20, marginBottom: 12 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10, flexShrink: 0,
            background: `linear-gradient(135deg, ${NAVY}, ${NAVY_2})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(10,22,40,0.25)',
          }}>
            <MdGroups style={{ color: '#6ee7b7', fontSize: 19 }} />
          </div>
          <h2 style={{ fontSize: 15.5, fontWeight: 800, color: NAVY_2, fontFamily: FONT, lineHeight: 1.3 }}>
            সকল ভিও গ্রুপ
          </h2>
          {!loading && (
            <span style={badgeStyle('#ecfdf5', '#a7f3d0', '#047857')}>
              {filteredGroups.length}টি
            </span>
          )}
          <div aria-hidden="true" style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${GOLD}88, #e6edf5)`, marginLeft: 4 }} />
        </div>

        {/* Loading */}
        {loading && (
          <div className="vo-grid">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 152, borderRadius: 18 }} />
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && filteredGroups.length === 0 && (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            background: '#fff', border: '1px dashed #dbe5f0', borderRadius: 18,
            padding: '40px 18px', textAlign: 'center', boxSizing: 'border-box',
          }}>
            <div style={{
              width: 68, height: 68, borderRadius: 18, marginBottom: 15,
              background: `linear-gradient(135deg, ${NAVY}, ${NAVY_2})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 20px rgba(10,22,40,0.22)',
            }}>
              <MdGroups style={{ fontSize: 34, color: '#6ee7b7' }} />
            </div>
            <h3 style={{ fontSize: 17, fontWeight: 800, color: NAVY_2, fontFamily: FONT, marginBottom: 6, lineHeight: 1.35 }}>কোনো ভিও পাওয়া যায়নি</h3>
            <p style={{ fontSize: 13, color: '#64748b', fontFamily: FONT, marginBottom: 18, lineHeight: 1.55 }}>নতুন ভিও গ্রুপ যোগ করুন</p>
            <button type="button" onClick={() => setShowAddModal(true)} className="vo-btn" style={primaryBtnStyle(false)}>
              <MdAdd style={{ fontSize: 19 }} />প্রথম ভিও যোগ করুন
            </button>
          </div>
        )}

        {/* VO Grid */}
        {!loading && filteredGroups.length > 0 && (
          <div className="vo-grid">
            {filteredGroups.map((vo, idx) => (
              <VOCard
                key={vo.id}
                vo={vo}
                memberCount={memberCounts[vo.vo_number] || 0}
                idx={idx}
                allowEdit={canEditRow(authState, vo)}
                allowDelete={canDeleteRow(authState, vo)}
                onClick={() => navigate(`/vo/${vo.vo_number}`)}
                onToggleDisable={() => toggleVODisabled(vo.id, !vo.is_disabled)}
                onEdit={() => {
                  const parts = (vo.collection_day || '১ম রবিবার').split(' ')
                  const week = parts[0] || '১ম'
                  const day = parts[1] || 'রবিবার'
                  setEditingVO({ ...vo, collection_day_week: week, collection_day_name: day })
                  setShowEditModal(true)
                }}
                onDelete={() => { if (window.confirm('এই ভিও মুছে ফেলতে চান?')) deleteVOGroup(vo.id) }}
              />
            ))}
          </div>
        )}

        {/* ── Add VO Modal (centered) ── */}
        {showAddModal && (
          <CenteredModal onClose={() => setShowAddModal(false)}>
            <ModalHeader
              icon={<MdGroups style={{ color: '#6ee7b7', fontSize: 20 }} />}
              title="নতুন ভিও যোগ করুন"
              onClose={() => setShowAddModal(false)}
            />
            <form onSubmit={handleAddVO} style={{ padding: '18px 18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label htmlFor="new-vo-number" style={labelStyle}>ভিও নম্বর <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  id="new-vo-number"
                  type="number"
                  value={newVO.vo_number}
                  onChange={e => setNewVO(p => ({ ...p, vo_number: e.target.value }))}
                  placeholder="যেমন: ১, ২, ৩..."
                  className="vo-input"
                  style={inputStyle}
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="new-vo-name" style={labelStyle}>ভিও নাম (ঐচ্ছিক)</label>
                <input
                  id="new-vo-name"
                  type="text"
                  value={newVO.vo_name}
                  onChange={e => setNewVO(p => ({ ...p, vo_name: e.target.value }))}
                  placeholder="বিবরণমূলক নাম"
                  className="vo-input"
                  style={inputStyle}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>সপ্তাহ</label>
                  <select
                    value={newVO.collection_day_week}
                    onChange={e => setNewVO(p => ({ ...p, collection_day_week: e.target.value }))}
                    className="vo-input"
                    style={inputStyle}
                  >
                    {['১ম', '২য়', '৩য়', '৪র্থ', '৫ম'].map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>বার</label>
                  <select
                    value={newVO.collection_day_name}
                    onChange={e => setNewVO(p => ({ ...p, collection_day_name: e.target.value }))}
                    className="vo-input"
                    style={inputStyle}
                  >
                    {['শনিবার', 'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
                <button id="cancel-vo-btn" type="button" onClick={() => setShowAddModal(false)} className="vo-btn" style={{ ...ghostBtnStyle, flex: 1 }}>বাতিল</button>
                <button id="submit-vo-btn" type="submit" disabled={addLoading} className="vo-btn" style={{ ...primaryBtnStyle(addLoading), flex: 1 }}>
                  {addLoading ? <><span className="spinner" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', flexShrink: 0 }} />যোগ হচ্ছে...</> : 'ভিও যোগ করুন'}
                </button>
              </div>
            </form>
          </CenteredModal>
        )}

        {/* ── Edit VO Modal (centered) ── */}
        {showEditModal && editingVO && (
          <CenteredModal onClose={() => setShowEditModal(false)}>
            <ModalHeader
              icon={<MdEdit style={{ color: '#6ee7b7', fontSize: 19 }} />}
              title="ভিও সম্পাদনা করুন"
              onClose={() => setShowEditModal(false)}
            />
            <form onSubmit={handleUpdateVO} style={{ padding: '18px 18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label htmlFor="edit-vo-number" style={labelStyle}>ভিও নম্বর <span style={{ color: '#dc2626' }}>*</span></label>
                <input
                  id="edit-vo-number"
                  type="number"
                  value={editingVO.vo_number}
                  onChange={e => setEditingVO(p => ({ ...p, vo_number: e.target.value }))}
                  className="vo-input"
                  style={inputStyle}
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="edit-vo-name" style={labelStyle}>ভিও নাম (ঐচ্ছিক)</label>
                <input
                  id="edit-vo-name"
                  type="text"
                  value={editingVO.vo_name || ''}
                  onChange={e => setEditingVO(p => ({ ...p, vo_name: e.target.value }))}
                  className="vo-input"
                  style={inputStyle}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>সপ্তাহ</label>
                  <select
                    value={editingVO.collection_day_week}
                    onChange={e => setEditingVO(p => ({ ...p, collection_day_week: e.target.value }))}
                    className="vo-input"
                    style={inputStyle}
                  >
                    {['১ম', '২য়', '৩য়', '৪র্থ', '৫ম'].map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>বার</label>
                  <select
                    value={editingVO.collection_day_name}
                    onChange={e => setEditingVO(p => ({ ...p, collection_day_name: e.target.value }))}
                    className="vo-input"
                    style={inputStyle}
                  >
                    {['শনিবার', 'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
                <button id="cancel-edit-vo-btn" type="button" onClick={() => setShowEditModal(false)} className="vo-btn" style={{ ...ghostBtnStyle, flex: 1 }}>বাতিল</button>
                <button id="submit-edit-vo-btn" type="submit" disabled={editLoading} className="vo-btn" style={{ ...primaryBtnStyle(editLoading), flex: 1 }}>
                  {editLoading ? <><span className="spinner" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', flexShrink: 0 }} />সেভ হচ্ছে...</> : 'আপডেট করুন'}
                </button>
              </div>
            </form>
          </CenteredModal>
        )}
      </div>
    </>
  )
}

export default VOListPage
