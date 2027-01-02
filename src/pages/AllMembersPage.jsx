import React, { useState, useMemo } from 'react'
import { useMembers } from '../hooks/useMembers'
import { useVOGroups } from '../hooks/useVOGroups'
// Note: useState is used directly for showFilters state
import MemberCard from '../components/MemberCard'
import MemberFormModal from '../components/MemberFormModal'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import BrandEmblem from '../components/BrandEmblem'
import { MdPersonAdd, MdSearch, MdPeople, MdRefresh, MdClose, MdTune } from 'react-icons/md'

/**
 * All members — professional navy/emerald redesign matching
 * Dashboard/Settings. Visual layer only: queries, search/filter,
 * 60-at-a-time pagination and add/edit/delete flows are unchanged.
 * All padding/margin is inline style (global unlayered reset in
 * index.css kills Tailwind spacing utilities).
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const AllMembersPage = () => {
  const { members, loading, addMember, updateMember, deleteMember, quickUpdateField, markAsPaid, fetchMembers } = useMembers()
  const { voGroups, disabledVoNumbers } = useVOGroups()

  const [searchQuery, setSearchQuery] = useState('')
  const [filterVO, setFilterVO] = useState('')
  const [filterDue, setFilterDue] = useState('')
  const [filterCalled, setFilterCalled] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  // filter বদলালে প্রথম ৬০টিতে ফিরে যাওয়া (effect ছাড়া, render-এর সময় adjust)
  const filterKey = [searchQuery, filterVO, filterDue, filterCalled].join('|')
  const [visible, setVisible] = useState({ key: filterKey, count: 60 })
  if (visible.key !== filterKey) setVisible({ key: filterKey, count: 60 })
  const visibleCount = visible.count
  const showMore = () => setVisible(v => ({ ...v, count: v.count + 60 }))

  const [showAddModal, setShowAddModal] = useState(false)
  const [editMember, setEditMember] = useState(null)
  const [deleteMemberData, setDeleteMemberData] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (disabledVoNumbers.includes(m.vo_number)) return false
      const q = searchQuery.toLowerCase()
      const matchSearch = !searchQuery ||
        m.full_name?.toLowerCase().includes(q) ||
        m.phone_number?.includes(searchQuery)
      const matchVO = !filterVO || m.vo_number === parseInt(filterVO)
      const matchDue = !filterDue || (filterDue === 'due' ? m.is_due : !m.is_due)
      const matchCalled = !filterCalled || (filterCalled === 'called' ? m.is_called : !m.is_called)
      return matchSearch && matchVO && matchDue && matchCalled
    })
  }, [members, searchQuery, filterVO, filterDue, filterCalled, disabledVoNumbers])

  const visibleMembers = filteredMembers.slice(0, visibleCount)

  const handleEditSubmit = async (data) => { await updateMember(editMember.id, data); setEditMember(null) }
  const handleDeleteConfirm = async () => {
    setDeleteLoading(true)
    await deleteMember(deleteMemberData.id)
    setDeleteLoading(false)
    setDeleteMemberData(null)
  }

  const clearFilters = () => { setSearchQuery(''); setFilterVO(''); setFilterDue(''); setFilterCalled('') }
  const hasFilters = searchQuery || filterVO || filterDue || filterCalled

  const activeFilterCount = [filterVO, filterDue, filterCalled].filter(Boolean).length
  const filtersActive = showFilters || activeFilterCount > 0

  const inputStyle = {
    width: '100%', height: 50, boxSizing: 'border-box',
    background: '#f8fafc', border: '1.5px solid #dbe5f0', borderRadius: 13,
    padding: '0 14px', fontSize: 14, color: '#1e293b', fontFamily: FONT,
    outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
  }

  return (
    <>
      <style>{`
        .members-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }
        @media (min-width: 600px) { .members-grid { grid-template-columns: 1fr 1fr; } }
        @media (min-width: 1100px) { .members-grid { grid-template-columns: 1fr 1fr 1fr; } }
        .am-input:focus {
          border-color: #10b981 !important;
          background: #fff !important;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.16);
        }
        .am-input::placeholder { color: #94a3b8; }
        .am-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .am-btn:active:not(:disabled) { transform: scale(0.98); }
        @keyframes amFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .am-rise { animation: amFadeUp 0.45s cubic-bezier(0.22,1,0.36,1) both; }
        @media (prefers-reduced-motion: reduce) { .am-rise { animation: none; } }
      `}</style>

      <div className="page-enter" style={{ maxWidth: 1200, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>

        {/* ── Header banner ── */}
        <div className="am-rise" style={{
          position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
          borderRadius: 20, padding: 'clamp(14px, 4vw, 22px)',
          marginBottom: 14,
          boxShadow: '0 14px 34px rgba(10,22,40,0.30)',
          boxSizing: 'border-box', minWidth: 0,
        }}>
          <div aria-hidden="true" style={{ position: 'absolute', top: -70, right: -50, width: 210, height: 210, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', bottom: -80, left: '32%', width: 190, height: 190, borderRadius: '50%', background: 'radial-gradient(circle, rgba(217,192,122,0.13), transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, background: `linear-gradient(90deg, transparent, ${GOLD}, rgba(52,211,153,0.55), transparent)` }} />

          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13, minWidth: 0, flex: '1 1 200px' }}>
              <BrandEmblem size={52} variant="topbar" />
              <div style={{ minWidth: 0 }}>
                <h1 style={{ fontSize: 'clamp(20px, 5vw, 24px)', fontWeight: 800, color: '#f8fafc', fontFamily: FONT, lineHeight: 1.25 }}>সকল সদস্য</h1>
                <p style={{ fontSize: 13, color: 'rgba(203,225,219,0.88)', fontFamily: FONT, marginTop: 3, lineHeight: 1.5 }}>
                  মোট <strong style={{ color: '#6ee7b7', fontWeight: 800 }}>{filteredMembers.length}</strong> জন সদস্য
                  {hasFilters ? ' (ফিল্টার অনুযায়ী)' : ''}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                id="refresh-members-btn"
                type="button"
                aria-label="সদস্য তালিকা রিফ্রেশ করুন"
                onClick={fetchMembers}
                className="am-btn"
                style={{
                  width: 48, height: 48, boxSizing: 'border-box', padding: 0,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 13, color: '#e2e8f0', cursor: 'pointer',
                  transition: 'background 0.2s, transform 0.15s', WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdRefresh className={loading ? 'spinner' : ''} style={{ fontSize: 20, color: '#6ee7b7' }} />
              </button>
              <button
                id="add-member-btn"
                type="button"
                onClick={() => setShowAddModal(true)}
                className="am-btn"
                style={{
                  height: 48, boxSizing: 'border-box', padding: '0 18px',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none',
                  borderRadius: 13, color: '#fff', cursor: 'pointer',
                  fontSize: 14.5, fontWeight: 700, fontFamily: FONT, whiteSpace: 'nowrap',
                  boxShadow: '0 8px 20px rgba(5,150,105,0.38)',
                  transition: 'transform 0.15s, box-shadow 0.2s', WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdPersonAdd style={{ fontSize: 19 }} />
                নতুন সদস্য
              </button>
            </div>
          </div>
        </div>

        {/* ── Search + Filter bar ── */}
        <div className="am-rise" style={{
          background: '#fff', borderRadius: 18, border: '1px solid #e6edf5',
          boxShadow: '0 2px 12px rgba(13,31,60,0.06)',
          padding: 'clamp(10px, 3vw, 14px)', marginBottom: 14,
          boxSizing: 'border-box', minWidth: 0, animationDelay: '0.06s',
        }}>
          {/* Search row */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 200px', minWidth: 0, position: 'relative' }}>
              <MdSearch style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: EMERALD, fontSize: 20, pointerEvents: 'none' }} />
              <input
                id="search-members"
                type="search"
                aria-label="নাম বা মোবাইল নম্বর দিয়ে সদস্য খুঁজুন"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="নাম বা মোবাইল নম্বর খুঁজুন..."
                className="am-input"
                style={{ ...inputStyle, paddingLeft: 42 }}
              />
            </div>
            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() => setShowFilters(f => !f)}
              className="am-btn"
              style={{
                height: 50, boxSizing: 'border-box', padding: '0 15px',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                borderRadius: 13,
                border: `1.5px solid ${filtersActive ? '#a7f3d0' : '#dbe5f0'}`,
                background: filtersActive ? '#ecfdf5' : '#f8fafc',
                color: filtersActive ? '#047857' : '#475569',
                cursor: 'pointer', fontWeight: 700, fontSize: 13.5, fontFamily: FONT,
                transition: 'background 0.2s, border-color 0.2s, color 0.2s, transform 0.15s',
                whiteSpace: 'nowrap', WebkitTapHighlightColor: 'transparent',
              }}
            >
              <MdTune style={{ fontSize: 18 }} />
              ফিল্টার
              {activeFilterCount > 0 && (
                <span style={{ background: EMERALD, color: '#fff', borderRadius: '50%', width: 19, height: 19, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, lineHeight: 1 }}>
                  {activeFilterCount}
                </span>
              )}
            </button>
            {hasFilters && (
              <button
                id="clear-filters-btn"
                type="button"
                onClick={clearFilters}
                className="am-btn"
                style={{
                  height: 50, boxSizing: 'border-box', padding: '0 14px', borderRadius: 13,
                  border: '1.5px solid #fecaca', background: '#fff', color: '#b91c1c',
                  cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                  fontSize: 13, fontWeight: 700, fontFamily: FONT,
                  whiteSpace: 'nowrap', transition: 'background 0.2s, transform 0.15s',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdClose style={{ fontSize: 16 }} />ক্লিয়ার
              </button>
            )}
          </div>

          {/* Filter dropdowns */}
          {showFilters && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 9, marginTop: 11, paddingTop: 11, borderTop: '1px solid #eef2f7' }}>
              {[
                {
                  id: 'filter-vo', val: filterVO, onChange: v => setFilterVO(v),
                  options: [{ v: '', l: 'সকল ভিও' }, ...voGroups.map(vo => ({ v: String(vo.vo_number), l: `VO-${String(vo.vo_number).padStart(2, '0')}` }))],
                },
                {
                  id: 'filter-due', val: filterDue, onChange: v => setFilterDue(v),
                  options: [{ v: '', l: 'বকেয়া অবস্থা' }, { v: 'due', l: 'বকেয়া আছে' }, { v: 'clear', l: 'বকেয়া নেই' }],
                },
                {
                  id: 'filter-called', val: filterCalled, onChange: v => setFilterCalled(v),
                  options: [{ v: '', l: 'কল অবস্থা' }, { v: 'called', l: 'কল হয়েছে' }, { v: 'not-called', l: 'কল হয়নি' }],
                },
              ].map(({ id, val, onChange, options }) => (
                <select
                  key={id} id={id} aria-label={options[0].l}
                  value={val}
                  onChange={e => onChange(e.target.value)}
                  className="am-input"
                  style={{
                    ...inputStyle, height: 48, fontSize: 13.5,
                    fontWeight: val ? 700 : 500,
                    color: val ? NAVY : '#475569',
                    borderColor: val ? '#a7f3d0' : '#dbe5f0',
                    background: val ? '#f0fdf9' : '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                </select>
              ))}
            </div>
          )}
        </div>

        {/* ── Loading skeletons ── */}
        {loading && (
          <div className="members-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 190, borderRadius: 16 }} />
            ))}
          </div>
        )}

        {/* ── Empty state ── */}
        {!loading && filteredMembers.length === 0 && (
          <div className="am-rise" style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: 'clamp(36px, 8vw, 56px) 18px', textAlign: 'center',
            background: '#fff', border: '1px dashed #cbd8e6', borderRadius: 18,
            boxSizing: 'border-box',
          }}>
            <div style={{
              width: 70, height: 70, borderRadius: 20, marginBottom: 15,
              background: 'linear-gradient(135deg,#0d1f3c,#123a3a)',
              border: '1px solid rgba(217,192,122,0.45)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 10px 24px rgba(13,31,60,0.25)',
            }}>
              <MdPeople style={{ fontSize: 34, color: '#6ee7b7' }} />
            </div>
            <h3 style={{ fontSize: 17.5, fontWeight: 800, color: NAVY, fontFamily: FONT, marginBottom: 7, lineHeight: 1.35 }}>
              কোনো সদস্য পাওয়া যায়নি
            </h3>
            <p style={{ fontSize: 13.5, color: '#64748b', fontFamily: FONT, marginBottom: 20, lineHeight: 1.6 }}>
              {hasFilters ? 'ফিল্টার পরিবর্তন করুন বা নতুন সদস্য যোগ করুন' : 'এখনো কোনো সদস্য যোগ করা হয়নি'}
            </p>
            {!hasFilters && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="am-btn"
                style={{
                  minHeight: 50, boxSizing: 'border-box', padding: '0 20px',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: 13,
                  color: '#fff', cursor: 'pointer', fontSize: 14.5, fontWeight: 700, fontFamily: FONT,
                  boxShadow: '0 8px 20px rgba(5,150,105,0.32)', WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdPersonAdd style={{ fontSize: 19 }} />
                প্রথম সদস্য যোগ করুন
              </button>
            )}
          </div>
        )}

        {/* ── Member cards ── */}
        {!loading && filteredMembers.length > 0 && (
          <div className="members-grid">
            {visibleMembers.map(member => (
              <MemberCard
                key={member.id}
                member={member}
                onEdit={setEditMember}
                onDelete={setDeleteMemberData}
                onToggleDue={(id, val) => quickUpdateField(id, 'is_due', val)}
                onToggleCalled={(id, val) => quickUpdateField(id, 'is_called', val)}
                onToggleConfirmed={(id, val) => quickUpdateField(id, 'is_confirmed', val)}
                onToggleLatePayer={(id, val) => quickUpdateField(id, 'is_late_payer', val)}
                onMarkPaid={markAsPaid}
              />
            ))}
          </div>
        )}

        {!loading && visibleCount < filteredMembers.length && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
            <button
              type="button"
              className="am-btn"
              onClick={showMore}
              style={{
                minHeight: 50, boxSizing: 'border-box', padding: '0 24px',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                background: '#fff', border: '1.5px solid #a7f3d0', borderRadius: 13,
                color: '#047857', cursor: 'pointer',
                fontSize: 14, fontWeight: 700, fontFamily: FONT,
                boxShadow: '0 2px 10px rgba(13,31,60,0.06)',
                transition: 'background 0.2s, transform 0.15s', WebkitTapHighlightColor: 'transparent',
              }}
            >
              আরো দেখান ({Math.min(visibleCount, filteredMembers.length)} / {filteredMembers.length})
            </button>
          </div>
        )}

      </div>

      {/* Modals */}
      <MemberFormModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onSubmit={addMember} voGroups={voGroups} />
      <MemberFormModal isOpen={!!editMember} onClose={() => setEditMember(null)} onSubmit={handleEditSubmit} editData={editMember} voGroups={voGroups} />
      <DeleteConfirmModal isOpen={!!deleteMemberData} onClose={() => setDeleteMemberData(null)} onConfirm={handleDeleteConfirm} memberName={deleteMemberData?.full_name} loading={deleteLoading} />
    </>
  )
}

export default AllMembersPage
