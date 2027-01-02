import React, { useState, useRef, useEffect } from 'react'
import { MdAdd, MdCheckCircle, MdPendingActions, MdPhone, MdDelete, MdHistory, MdBook, MdBookmarkAdd, MdMoreVert, MdCheck, MdClose } from 'react-icons/md'
import { useCollections } from '../hooks/useCollections'
import { useVOGroups } from '../hooks/useVOGroups'
import { useAuthStore, canDeleteRow } from '../store/authStore'
import CollectionFormModal from '../components/CollectionFormModal'
import BrandEmblem from '../components/BrandEmblem'
import { DHAKA_TIME_ZONE } from '../lib/date'

/**
 * Collections — professional navy/emerald redesign matching
 * Dashboard/Settings. Visual layer only: queries, tabs, khata toggle,
 * posting completion, delete gating and confirms are unchanged.
 * All spacing is inline style (global `* { margin:0; padding:0 }` reset
 * in index.css kills Tailwind spacing utilities).
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const bannerStyle = {
  position: 'relative', overflow: 'hidden',
  background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
  borderRadius: 20, padding: 'clamp(16px,4vw,24px)',
  boxShadow: '0 14px 34px rgba(8,20,38,0.28)',
  boxSizing: 'border-box', minWidth: 0,
}

const chipStyle = {
  background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: 14, padding: '9px 16px', textAlign: 'center', minWidth: 80,
  boxSizing: 'border-box',
}

/* ── 3-dot menu for Collection card ── */
const CollectionMenu = ({ onDelete, allowDelete }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef()

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  if (!allowDelete) return null

  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        type="button"
        className="col-btn"
        aria-label="কালেকশন অপশন"
        aria-expanded={open}
        onClick={e => { e.stopPropagation(); setOpen(o => !o) }}
        style={{
          width: 36, height: 36, borderRadius: 10, padding: 0,
          border: '1px solid #dbe5f0',
          background: open ? '#eef2f7' : '#fff',
          color: '#64748b', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <MdMoreVert style={{ fontSize: 18 }} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 42, right: 0, zIndex: 300,
          background: '#fff', borderRadius: 12,
          boxShadow: '0 10px 32px rgba(10,22,40,0.16)',
          border: '1px solid #e6edf5', overflow: 'hidden', minWidth: 140,
          animation: 'scaleUp 0.15s ease-out',
        }}>
          <button className="col-btn" onClick={() => { setOpen(false); if(window.confirm('মুছে ফেলতে চান?')) onDelete() }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px', border: 'none', background: 'none', color: '#dc2626', fontSize: 13.5, fontWeight: 600, fontFamily: FONT, cursor: 'pointer', textAlign: 'left', boxSizing: 'border-box' }}
            onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}>
            <MdDelete style={{ fontSize: 17 }} />মুছে ফেলুন
          </button>
        </div>
      )}
    </div>
  )
}

const AmountBox = ({ label, prev, current }) => (
  <div style={{ background: '#f8fafc', border: '1px solid #eef2f7', borderRadius: 12, padding: '10px 12px', minWidth: 0, boxSizing: 'border-box' }}>
    <p style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: FONT, lineHeight: 1.4 }}>{label}</p>
    <p style={{ fontSize: 14.5, fontWeight: 800, color: NAVY, fontFamily: FONT, textAlign: 'right', marginTop: 3, overflowWrap: 'anywhere' }}>
      {prev} ৳ <span style={{ color: EMERALD }}>+ {current} ৳</span>
    </p>
  </div>
)

const CollectionCard = ({ data, onComplete, onDelete, onToggleKhata, allowDelete }) => {
  const m = data.members || {}
  const isPending = data.status === 'pending'
  const khataWritten = data.khata_written === true
  const name = m.full_name || 'নাম নেই'
  return (
    <div className="col-card" style={{
      background: '#fff', borderRadius: 18,
      border: '1px solid #e6edf5',
      padding: 16, display: 'flex', flexDirection: 'column', gap: 12,
      boxShadow: '0 2px 12px rgba(10,22,40,0.06)',
      position: 'relative', overflow: 'hidden', minWidth: 0, boxSizing: 'border-box',
    }}>
      <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: khataWritten ? 'linear-gradient(90deg,#059669,#10b98166)' : 'linear-gradient(90deg,#d97706,#d9c07a66)' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
          <div aria-hidden="true" style={{
            width: 44, height: 44, borderRadius: 13, flexShrink: 0,
            background: 'linear-gradient(135deg,#0d1f3c,#123a6e)',
            color: '#6ee7b7', fontSize: 18, fontWeight: 800, fontFamily: FONT,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(13,31,60,0.22)',
          }}>
            {name.charAt(0)}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, fontFamily: FONT, lineHeight: 1.3, overflowWrap: 'anywhere' }}>
              {name}
            </h3>
            <p style={{ fontSize: 12, color: '#64748b', fontFamily: FONT, marginTop: 2, lineHeight: 1.45 }}>
              সদস্য নং: #{m.member_number || '--'} &nbsp;•&nbsp; <strong style={{ color: EMERALD }}>ভিও - {String(m.vo_number || data.vo_number).padStart(2,'0')}</strong>
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, flexShrink: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
            <div style={{ background: isPending ? '#fef3c7' : '#dcfce7', color: isPending ? '#b45309' : '#166534', padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 700, fontFamily: FONT, whiteSpace: 'nowrap' }}>
              {new Date(data.transaction_date).toLocaleDateString('bn-BD', { timeZone: DHAKA_TIME_ZONE })}
            </div>
            <div style={{
              background: khataWritten ? '#ecfdf5' : '#fffbeb',
              border: `1px solid ${khataWritten ? '#a7f3d0' : '#fde68a'}`,
              color: khataWritten ? '#047857' : '#92400e',
              padding: '2px 9px', borderRadius: 999, fontSize: 11, fontWeight: 700,
              fontFamily: FONT,
              display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap',
            }}>
              <MdBook style={{ fontSize: 12 }} />
              {khataWritten ? 'বই লেখা হয়েছে' : 'বই লেখা হয়নি'}
            </div>
          </div>
          <CollectionMenu onDelete={() => onDelete(data.id)} allowDelete={allowDelete} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <AmountBox label="আগের সঞ্চয় / বর্তমান জমা" prev={data.prev_savings} current={data.current_savings} />
        <AmountBox label="আগের কিস্তি / বর্তমান কিস্তি" prev={data.prev_installment} current={data.current_installment} />
      </div>

      {data.bkash_number && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span style={{ width: 28, height: 28, borderRadius: 8, background: '#ecfdf5', border: '1px solid #d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <MdPhone style={{ color: EMERALD, fontSize: 15 }} />
          </span>
          <span style={{ fontSize: 13.5, color: '#334155', fontWeight: 600, fontFamily: FONT, overflowWrap: 'anywhere' }}>
            বিকাশ: {data.bkash_number}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 4 }}>
        {/* Khata toggle button */}
        <button
          type="button"
          className="col-btn"
          onClick={() => onToggleKhata(data.id, !khataWritten)}
          title={khataWritten ? 'বই লেখা হয়নি হিসেবে চিহ্নিত করুন' : 'বই লেখা হয়েছে হিসেবে চিহ্নিত করুন'}
          style={{
            padding: '10px 14px', minHeight: 46, boxSizing: 'border-box',
            background: khataWritten ? '#ecfdf5' : '#fffbeb',
            color: khataWritten ? '#047857' : '#92400e',
            border: `1px solid ${khataWritten ? '#a7f3d0' : '#fde68a'}`,
            borderRadius: 12, fontSize: 13.5, fontWeight: 700,
            fontFamily: FONT,
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
            transition: 'background 0.2s ease', flexShrink: 0,
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          <MdBookmarkAdd style={{ fontSize: 16 }} />
          {khataWritten ? <>হ্যা <MdCheck style={{ fontSize: 15 }} /></> : <>না <MdClose style={{ fontSize: 15 }} /></>}
        </button>

        {isPending && (
          <button
            type="button"
            className="col-btn"
            onClick={() => onComplete(data.id)}
            style={{
              flex: 1, minHeight: 46, boxSizing: 'border-box',
              background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff',
              border: 'none', borderRadius: 12, padding: '10px 14px',
              fontSize: 13.5, fontWeight: 700, fontFamily: FONT, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              boxShadow: '0 6px 16px rgba(5,150,105,0.28)',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <MdCheckCircle style={{ fontSize: 17 }} /> পোস্টিং সাবমিট
          </button>
        )}
      </div>
    </div>
  )
}

const CollectionsPage = () => {
  const { pendingCollections, completedCollections, loading, addCollection, markAsCompleted, deleteCollection, updateKhataStatus } = useCollections()
  const { activeVoGroups: voGroups } = useVOGroups()
  const authState = useAuthStore()
  const [activeTab, setActiveTab] = useState('pending')
  const [showAdd, setShowAdd] = useState(false)

  const activeData = activeTab === 'pending' ? pendingCollections : completedCollections

  const tabStyle = (active, activeColor) => ({
    flex: 1, padding: '11px 10px', minHeight: 48, borderRadius: 11, border: 'none', cursor: 'pointer',
    background: active ? '#fff' : 'transparent',
    color: active ? activeColor : '#64748b',
    fontWeight: 700, fontFamily: FONT, fontSize: 14,
    boxShadow: active ? '0 2px 8px rgba(10,22,40,0.08)' : 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    transition: 'background 0.2s ease, color 0.2s ease',
    WebkitTapHighlightColor: 'transparent', boxSizing: 'border-box', minWidth: 0,
  })

  return (
    <>
      <style>{`
        .col-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .col-btn:active:not(:disabled) { transform: scale(0.985); }
        @media (prefers-reduced-motion: reduce) { .col-card { animation: none !important; } }
      `}</style>
      <div className="page-enter" style={{ maxWidth: 900, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        {/* ── Header banner ── */}
        <div style={{ ...bannerStyle, marginBottom: 16 }}>
          <div aria-hidden="true" style={{ position: 'absolute', top: -60, right: -40, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 200px' }}>
              <BrandEmblem size={52} variant="topbar" />
              <div style={{ minWidth: 0 }}>
                <h1 style={{ fontSize: 'clamp(19px,5vw,23px)', fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.25 }}>পোস্টিং ও কালেকশন</h1>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>অপেক্ষমাণ কালেকশন এবং পোস্টিং হিস্ট্রি</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'stretch' }}>
              <div style={chipStyle}>
                <div style={{ fontSize: 21, fontWeight: 800, color: '#fcd34d', lineHeight: 1.1 }}>{loading ? '...' : pendingCollections.length}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>পেন্ডিং</div>
              </div>
              <div style={chipStyle}>
                <div style={{ fontSize: 21, fontWeight: 800, color: '#6ee7b7', lineHeight: 1.1 }}>{loading ? '...' : completedCollections.length}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>কমপ্লিট</div>
              </div>
              <button
                type="button"
                className="col-btn"
                onClick={() => setShowAdd(true)}
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  padding: '10px 18px', minHeight: 50, boxSizing: 'border-box',
                  background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff',
                  border: 'none', borderRadius: 13, fontSize: 14, fontWeight: 700,
                  fontFamily: FONT, cursor: 'pointer',
                  boxShadow: '0 6px 16px rgba(5,150,105,0.35)',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdAdd style={{ fontSize: 19 }} /> নতুন এন্ট্রি
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, background: '#eef2f7', border: '1px solid #e6edf5', padding: 4, borderRadius: 14, boxSizing: 'border-box' }}>
          <button
            type="button"
            className="col-btn"
            onClick={() => setActiveTab('pending')}
            style={tabStyle(activeTab === 'pending', '#b45309')}
          >
            <MdPendingActions style={{ fontSize: 18, flexShrink: 0 }} />
            পেন্ডিং ({pendingCollections.length})
          </button>
          <button
            type="button"
            className="col-btn"
            onClick={() => setActiveTab('completed')}
            style={tabStyle(activeTab === 'completed', EMERALD)}
          >
            <MdHistory style={{ fontSize: 18, flexShrink: 0 }} />
            কমপ্লিট হিস্ট্রি
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
            {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 200, borderRadius: 18 }} />)}
          </div>
        ) : activeData.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 18, padding: '44px 20px', textAlign: 'center', border: '1px dashed #cbd5e1', boxSizing: 'border-box' }}>
            <div style={{ width: 60, height: 60, borderRadius: 16, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <MdPendingActions style={{ fontSize: 30, color: '#94a3b8' }} />
            </div>
            <h3 style={{ fontSize: 16, color: NAVY, fontFamily: FONT, fontWeight: 700 }}>
              কোনো ডাটা নেই
            </h3>
            <p style={{ fontSize: 13, color: '#64748b', fontFamily: FONT, marginTop: 5, lineHeight: 1.55 }}>
              {activeTab === 'pending' ? 'এই মুহূর্তে কোনো অপেক্ষমাণ কালেকশন নেই' : 'কোনো কমপ্লিট হওয়া পোস্টিং হিস্ট্রি নেই'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
            {activeData.map(c => (
              <CollectionCard
                key={c.id} data={c}
                onComplete={markAsCompleted}
                onDelete={deleteCollection}
                onToggleKhata={updateKhataStatus}
                allowDelete={canDeleteRow(authState, c)}
              />
            ))}
          </div>
        )}

      </div>

      <CollectionFormModal
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        voGroups={voGroups}
        onSubmit={async (data) => {
          const res = await addCollection(data)
          return res
        }}
      />
    </>
  )
}

export default CollectionsPage
