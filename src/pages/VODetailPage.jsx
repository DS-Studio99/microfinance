import React, { useState, useMemo } from 'react'
import toast from 'react-hot-toast'
import { useParams, useNavigate } from 'react-router-dom'
import { useMembers } from '../hooks/useMembers'
import { useVOGroups, useVOStats } from '../hooks/useVOGroups'
import MemberCard from '../components/MemberCard'
import MemberFormModal from '../components/MemberFormModal'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import BrandEmblem from '../components/BrandEmblem'
import { todayDhaka } from '../lib/date'
import {
  MdPeople, MdPhone, MdToday, MdWarning, MdPersonAdd,
  MdSearch, MdArrowBack, MdRefresh, MdCalendarToday, MdTune
} from 'react-icons/md'

/**
 * VO detail — professional navy/emerald redesign matching Dashboard/Settings.
 * Visual layer only: queries, filters, bulk-date save, member add/edit/delete
 * (via the existing modal components), toggles, toasts and routes unchanged.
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
  background: '#fff', border: '1.5px solid #dbe5f0', borderRadius: 12,
  padding: '0 14px', fontSize: 14.5, color: '#0f172a',
  fontFamily: FONT, outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
}

const primaryBtnStyle = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
  minHeight: 46, boxSizing: 'border-box',
  background: 'linear-gradient(135deg,#10b981,#059669)',
  color: '#fff', border: 'none', borderRadius: 12,
  padding: '0 16px', fontSize: 14, fontWeight: 700,
  fontFamily: FONT, lineHeight: 1.4, whiteSpace: 'nowrap',
  cursor: 'pointer', boxShadow: '0 6px 16px rgba(5,150,105,0.28)',
  WebkitTapHighlightColor: 'transparent',
}

const glassBtnStyle = {
  width: 42, height: 42, borderRadius: 12, flexShrink: 0, padding: 0,
  border: '1px solid rgba(255,255,255,0.18)',
  background: 'rgba(255,255,255,0.1)', color: '#fff', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  transition: 'background 0.15s', WebkitTapHighlightColor: 'transparent',
}

const badgeStyle = (bg, border, color) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6,
  background: bg, border: `1px solid ${border}`, borderRadius: 999,
  padding: '3px 11px', fontSize: 12, fontWeight: 700, color,
  fontFamily: FONT, lineHeight: 1.5, whiteSpace: 'nowrap',
})

const StatPill = ({ title, value, icon: Icon, color, loading }) => (
  <div style={{
    background: '#fff',
    border: '1px solid #e6edf5', borderRadius: 16,
    padding: '14px 15px 13px',
    display: 'flex', alignItems: 'center', gap: 11,
    boxShadow: '0 2px 12px rgba(10,22,40,0.05)',
    position: 'relative', overflow: 'hidden',
    minWidth: 0, boxSizing: 'border-box',
  }}>
    <div aria-hidden="true" style={{
      position: 'absolute', top: 0, left: 0, right: 0, height: 3,
      background: `linear-gradient(90deg, ${color}, ${color}55)`,
    }} />
    <div style={{
      width: 42, height: 42, borderRadius: 12, flexShrink: 0,
      background: `${color}14`, border: `1px solid ${color}26`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon style={{ fontSize: 21, color }} />
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      {loading
        ? <div className="skeleton" style={{ width: 42, height: 24, marginBottom: 4, borderRadius: 8 }} />
        : <p style={{ fontSize: 23, fontWeight: 800, color: NAVY_2, lineHeight: 1.1, textAlign: 'right' }}>{value}</p>
      }
      <p style={{ fontSize: 12, fontWeight: 600, color: '#64748b', fontFamily: FONT, marginTop: 2, lineHeight: 1.4, textAlign: 'right' }}>{title}</p>
    </div>
  </div>
)

const VODetailPage = () => {
  const { voNumber } = useParams()
  const navigate = useNavigate()
  const voNum = parseInt(voNumber)
  const { members, loading: membersLoading, addMember, updateMember, deleteMember, quickUpdateField, markAsPaid, setNextMonthDateForPaidMembers, fetchMembers } = useMembers(voNum)
  const { voGroups } = useVOGroups()
  const { stats, loading: statsLoading, fetchStats } = useVOStats(voNum)

  const [bulkNextDate, setBulkNextDate] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [filterDue, setFilterDue] = useState('')
  const [filterCalled, setFilterCalled] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editMember, setEditMember] = useState(null)
  const [deleteMemberData, setDeleteMemberData] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const today = todayDhaka()
  const todayMembers = useMemo(() => members.filter(m => m.loan_payment_date === today), [members, today])
  const filteredMembers = useMemo(() => {
    let list = members.filter(m => {
      const q = searchQuery.toLowerCase()
      return (
        (!searchQuery || m.full_name?.toLowerCase().includes(q) || m.phone_number?.includes(searchQuery)) &&
        (!filterDue ||
          (filterDue === 'due' ? m.is_due :
           filterDue === 'clear' ? !m.is_due :
           filterDue === 'paid_today' ? m.last_paid_date === today : true)) &&
        (!filterCalled || (filterCalled === 'called' ? m.is_called : !m.is_called))
      )
    })
    return list.sort((a, b) => {
      const numA = a.member_number || ''
      const numB = b.member_number || ''
      return numA.localeCompare(numB, undefined, { numeric: true, sensitivity: 'base' })
    })
  }, [members, searchQuery, filterDue, filterCalled, today])

  const voInfo = voGroups.find(v => v.vo_number === voNum)

  const handleEditSubmit = async (data) => { await updateMember(editMember.id, data); setEditMember(null); fetchStats() }
  const handleDeleteConfirm = async () => {
    setDeleteLoading(true)
    await deleteMember(deleteMemberData.id)
    setDeleteLoading(false)
    setDeleteMemberData(null)
    fetchStats()
  }

  return (
    <>
      <style>{`
        .vo-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        @media (min-width: 768px) { .vo-detail-grid { grid-template-columns: repeat(4, 1fr); } }
        .members-grid-2 {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }
        @media (min-width: 580px) { .members-grid-2 { grid-template-columns: 1fr 1fr; } }
        @media (min-width: 1080px) { .members-grid-2 { grid-template-columns: 1fr 1fr 1fr; } }
        .vod-input:focus {
          border-color: #059669 !important;
          background: #fff !important;
          box-shadow: 0 0 0 3px rgba(5,150,105,0.14);
        }
        .vod-input::placeholder { color: #94a3b8; }
        .vod-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .vod-btn:active:not(:disabled) { transform: scale(0.985); }
        @media (prefers-reduced-motion: reduce) {
          .vod-rise { animation: none !important; }
        }
      `}</style>

      <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        {/* ── Header banner ── */}
        <div className="vod-rise" style={{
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

          <div style={{ position: 'relative', zIndex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <button
                id="back-to-vo-list"
                type="button"
                aria-label="ভিও তালিকায় ফিরুন"
                onClick={() => navigate('/vo-list')}
                className="vod-btn"
                style={glassBtnStyle}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.22)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              >
                <MdArrowBack style={{ fontSize: 20 }} />
              </button>
              <BrandEmblem size={50} variant="topbar" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h1 style={{
                  fontSize: 'clamp(19px,5vw,24px)', fontWeight: 800, color: '#fff',
                  fontFamily: FONT, lineHeight: 1.3,
                  display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
                }}>
                  ভিও নং- {String(voNum).padStart(2, '0')}
                  {voInfo?.vo_name && (
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: 'rgba(255,255,255,0.75)' }}>
                      ({voInfo.vo_name})
                    </span>
                  )}
                </h1>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>
                  ভিও বিস্তারিত তথ্য
                </p>
              </div>
              <button
                id="refresh-vo-btn"
                type="button"
                aria-label="রিফ্রেশ করুন"
                onClick={() => { fetchMembers(); fetchStats() }}
                className="vod-btn"
                style={glassBtnStyle}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.22)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              >
                <MdRefresh className={membersLoading ? 'spinner' : ''} style={{ fontSize: 19 }} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                {voInfo?.collection_day && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    background: 'rgba(217,192,122,0.14)', border: '1px solid rgba(217,192,122,0.45)',
                    borderRadius: 999, padding: '5px 12px',
                    fontSize: 12.5, fontWeight: 700, color: '#e8d5a0', fontFamily: FONT, lineHeight: 1.5,
                  }}>
                    <MdCalendarToday style={{ fontSize: 14 }} />
                    কালেকশন: {voInfo.collection_day}
                  </span>
                )}
                {[
                  { label: 'মোট সদস্য', value: stats.totalMembers },
                  { label: 'আজ পরিশোধ', value: stats.todayPayments },
                  { label: 'বকেয়া', value: stats.dueMembers },
                ].map(({ label, value }) => (
                  <span key={label} style={{
                    display: 'inline-flex', alignItems: 'baseline', gap: 6,
                    background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: 999, padding: '5px 12px', lineHeight: 1.5,
                  }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: '#fff' }}>
                      {statsLoading ? '...' : value}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.7)', fontFamily: FONT }}>{label}</span>
                  </span>
                ))}
            </div>
          </div>
        </div>

        {/* ── Stats cards ── */}
        <div className="vo-detail-grid" style={{ marginTop: 14 }}>
          {[
            { title: 'মোট সদস্য', value: stats.totalMembers, icon: MdPeople, color: NAVY_2 },
            { title: 'কল করা হয়েছে', value: stats.calledMembers, icon: MdPhone, color: EMERALD },
            { title: 'আজ পরিশোধ', value: stats.todayPayments, icon: MdToday, color: '#d97706' },
            { title: 'বকেয়া', value: stats.dueMembers, icon: MdWarning, color: '#dc2626' },
          ].map(s => <StatPill key={s.title} {...s} loading={statsLoading} />)}
        </div>

        {/* ── Bulk next month setter ── */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: '#fff', border: '1px solid #e6edf5', borderRadius: 16,
          boxShadow: '0 2px 12px rgba(10,22,40,0.05)',
          padding: '13px 15px', marginTop: 12,
          flexWrap: 'wrap', gap: 11, boxSizing: 'border-box', minWidth: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <span style={{
              width: 40, height: 40, borderRadius: 11, flexShrink: 0,
              background: '#ecfdf5', border: '1px solid #a7f3d0',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MdCalendarToday style={{ color: EMERALD, fontSize: 20 }} />
            </span>
            <span style={{ fontSize: 14.5, fontWeight: 700, color: NAVY_2, fontFamily: FONT, lineHeight: 1.4 }}>
              আগামী মাসের কিস্তি:
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, flex: '1 1 230px', minWidth: 0 }}>
            <input
              type="date"
              value={bulkNextDate}
              onChange={e => setBulkNextDate(e.target.value)}
              aria-label="আগামী মাসের কিস্তির তারিখ"
              className="vod-input"
              style={{ ...inputStyle, flex: 1, minWidth: 0, width: 'auto', padding: '0 11px', fontSize: 13.5 }}
            />
            <button
              type="button"
              className="vod-btn"
              onClick={async () => {
                if (!bulkNextDate) return toast.error('দয়া করে তারিখ নির্বাচন করুন')
                const res = await setNextMonthDateForPaidMembers(bulkNextDate)
                if (!res?.error && voInfo?.id) {
                  const { supabase: sb } = await import('../lib/supabase')
                  await sb.from('vo_groups').update({ next_kisti_date: bulkNextDate }).eq('id', voInfo.id)
                }
              }}
              style={{ ...primaryBtnStyle, minHeight: 50, padding: '0 22px', fontSize: 14.5 }}
            >
              সেভ
            </button>
          </div>
        </div>

        {/* ── Today's payments ── */}
        {todayMembers.length > 0 && (
          <div style={{
            background: '#fff',
            border: '1px solid #f3e2b3',
            borderRadius: 18, padding: '15px 14px 14px',
            boxShadow: '0 2px 12px rgba(10,22,40,0.05)',
            marginTop: 14, boxSizing: 'border-box', minWidth: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 13, flexWrap: 'wrap', minWidth: 0 }}>
              <span style={{
                width: 38, height: 38, borderRadius: 11, flexShrink: 0,
                background: 'linear-gradient(135deg,#f59e0b,#d97706)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 6px 14px rgba(217,119,6,0.28)',
              }}>
                <MdCalendarToday style={{ color: '#fff', fontSize: 19 }} />
              </span>
              <h2 style={{ fontSize: 15.5, fontWeight: 800, color: NAVY_2, fontFamily: FONT, lineHeight: 1.35 }}>
                আজ ঋণ পরিশোধের তালিকা
              </h2>
              <span style={badgeStyle('#fffbeb', '#fde68a', '#b45309')}>
                {todayMembers.length} জন
              </span>
              <div aria-hidden="true" style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${GOLD}88, #f1f5f9)`, minWidth: 24 }} />
            </div>
            <div className="members-grid-2">
              {todayMembers.map(m => (
                <MemberCard key={m.id} member={m}
                  onEdit={setEditMember} onDelete={setDeleteMemberData}
                  onToggleDue={(id, v) => { quickUpdateField(id, 'is_due', v); fetchStats() }}
                  onToggleCalled={(id, v) => { quickUpdateField(id, 'is_called', v); fetchStats() }}
                  onToggleConfirmed={(id, v) => { quickUpdateField(id, 'is_confirmed', v); fetchStats() }}
                  onToggleLatePayer={(id, v) => { quickUpdateField(id, 'is_late_payer', v); fetchStats() }}
                  onMarkPaid={(member) => { markAsPaid(member); fetchStats() }}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── All Members Section ── */}
        <div style={{
          background: '#fff', border: '1px solid #e6edf5', borderRadius: 18,
          boxShadow: '0 2px 12px rgba(10,22,40,0.05)',
          overflow: 'hidden', marginTop: 14, boxSizing: 'border-box', minWidth: 0,
        }}>
          {/* Section header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '15px 15px 13px', borderBottom: '1px solid #eef2f7',
            flexWrap: 'wrap', gap: 11, minWidth: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
              <span style={{
                width: 38, height: 38, borderRadius: 11, flexShrink: 0,
                background: `linear-gradient(135deg, ${NAVY}, ${NAVY_2})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(10,22,40,0.25)',
              }}>
                <MdPeople style={{ color: '#6ee7b7', fontSize: 20 }} />
              </span>
              <h2 style={{ fontSize: 15.5, fontWeight: 800, color: NAVY_2, fontFamily: FONT, lineHeight: 1.35 }}>
                এই ভিও-র সকল সদস্য
              </h2>
              {!membersLoading && (
                <span style={badgeStyle('#ecfdf5', '#a7f3d0', '#047857')}>
                  {filteredMembers.length} জন
                </span>
              )}
            </div>
            <button
              id="add-member-vo-btn"
              type="button"
              onClick={() => setShowAddModal(true)}
              className="vod-btn"
              style={primaryBtnStyle}
            >
              <MdPersonAdd style={{ fontSize: 18 }} />
              নতুন সদস্য
            </button>
          </div>

          {/* Search + filters */}
          <div style={{ padding: '13px 15px', background: '#f8fafc', borderBottom: '1px solid #eef2f7' }}>
            <div style={{ display: 'flex', gap: 8, minWidth: 0 }}>
              <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
                <MdSearch style={{
                  position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                  color: EMERALD, fontSize: 20, pointerEvents: 'none',
                }} />
                <input
                  id="vo-search-members"
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="নাম বা মোবাইল..."
                  aria-label="নাম বা মোবাইল দিয়ে খুঁজুন"
                  className="vod-input"
                  style={{ ...inputStyle, paddingLeft: 44 }}
                />
              </div>
              <button
                type="button"
                aria-expanded={showFilters}
                onClick={() => setShowFilters(f => !f)}
                className="vod-btn"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  height: 50, boxSizing: 'border-box', flexShrink: 0,
                  padding: '0 16px', borderRadius: 12,
                  border: `1.5px solid ${showFilters ? EMERALD : '#dbe5f0'}`,
                  background: showFilters ? '#ecfdf5' : '#fff',
                  color: showFilters ? '#047857' : '#475569',
                  cursor: 'pointer', fontSize: 14, fontWeight: 700,
                  fontFamily: FONT, lineHeight: 1.4,
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdTune style={{ fontSize: 18 }} />ফিল্টার
              </button>
            </div>
            {showFilters && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 9 }}>
                {[
                  { id: 'vo-filter-due', val: filterDue, onChange: v => setFilterDue(v), opts: [['', 'সকল বকেয়া'], ['due', 'বকেয়া আছে'], ['clear', 'বকেয়া নেই'], ['paid_today', 'আজকের পরিশোধ']] },
                  { id: 'vo-filter-called', val: filterCalled, onChange: v => setFilterCalled(v), opts: [['', 'কল অবস্থা'], ['called', 'কল হয়েছে'], ['not-called', 'কল হয়নি']] },
                ].map(({ id, val, onChange, opts }) => (
                  <select key={id} id={id} value={val} onChange={e => onChange(e.target.value)} className="vod-input" style={{ ...inputStyle, minWidth: 0, padding: '0 11px', fontSize: 14 }}>
                    {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                ))}
              </div>
            )}
          </div>

          {/* Member grid */}
          <div style={{ padding: 14 }}>
            {membersLoading && (
              <div className="members-grid-2">
                {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 188, borderRadius: 16 }} />)}
              </div>
            )}

            {!membersLoading && filteredMembers.length === 0 && (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                textAlign: 'center', padding: '38px 16px', boxSizing: 'border-box',
              }}>
                <span style={{
                  width: 64, height: 64, borderRadius: 18, marginBottom: 14,
                  background: `linear-gradient(135deg, ${NAVY}, ${NAVY_2})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 8px 20px rgba(10,22,40,0.22)',
                }}>
                  <MdPeople style={{ fontSize: 32, color: '#6ee7b7' }} />
                </span>
                <p style={{ fontSize: 15.5, fontWeight: 800, color: NAVY_2, fontFamily: FONT, marginBottom: 14, lineHeight: 1.4 }}>কোনো সদস্য পাওয়া যায়নি</p>
                <button type="button" onClick={() => setShowAddModal(true)} className="vod-btn" style={{ ...primaryBtnStyle, minHeight: 50 }}>
                  <MdPersonAdd style={{ fontSize: 18 }} />নতুন সদস্য যোগ করুন
                </button>
              </div>
            )}

            {!membersLoading && filteredMembers.length > 0 && (
              <div className="members-grid-2">
                {filteredMembers.map(m => (
                  <MemberCard key={m.id} member={m}
                    onEdit={setEditMember} onDelete={setDeleteMemberData}
                    onToggleDue={(id, v) => { quickUpdateField(id, 'is_due', v); fetchStats() }}
                    onToggleCalled={(id, v) => { quickUpdateField(id, 'is_called', v); fetchStats() }}
                    onToggleConfirmed={(id, v) => { quickUpdateField(id, 'is_confirmed', v); fetchStats() }}
                    onToggleLatePayer={(id, v) => { quickUpdateField(id, 'is_late_payer', v); fetchStats() }}
                    onMarkPaid={(member) => { markAsPaid(member); fetchStats() }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Modals */}
      <MemberFormModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onSubmit={async d => { await addMember(d); fetchStats() }} voGroups={voGroups} defaultVONumber={voNum} />
      <MemberFormModal isOpen={!!editMember} onClose={() => setEditMember(null)} onSubmit={handleEditSubmit} editData={editMember} voGroups={voGroups} />
      <DeleteConfirmModal isOpen={!!deleteMemberData} onClose={() => setDeleteMemberData(null)} onConfirm={handleDeleteConfirm} memberName={deleteMemberData?.full_name} loading={deleteLoading} />
    </>
  )
}

export default VODetailPage
