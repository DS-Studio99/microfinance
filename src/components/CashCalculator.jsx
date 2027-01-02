import React, { useState, useMemo } from 'react'
import { MdCalculate, MdRestartAlt, MdOutlinePayments, MdSave, MdDeleteOutline } from 'react-icons/md'
import toast from 'react-hot-toast'

/**
 * Cash calculator (embedded in the Dashboard bottom grid) — professional
 * navy/emerald redesign. Visual layer only: denominations, math,
 * localStorage save/delete/reset and toasts are unchanged.
 *
 * Spacing is inline style throughout: the unlayered global reset in
 * index.css (`* { margin:0; padding:0 }`) silently kills Tailwind
 * padding/margin utilities.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const denominations = [
  { value: 1000, label: '১০০০ টাকা' },
  { value: 500, label: '৫০০ টাকা' },
  { value: 200, label: '২০০ টাকা' },
  { value: 100, label: '১০০ টাকা' },
  { value: 50, label: '৫০ টাকা' },
  { value: 20, label: '২০ টাকা' },
  { value: 10, label: '১০ টাকা' },
  { value: 5, label: '৫ টাকা' },
]

const CashCalculator = () => {
  const [counts, setCounts] = useState(() => {
    const saved = localStorage.getItem('taka_calculator_counts')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {
        // নষ্ট saved data — খালি হিসাব থেকে শুরু
      }
    }
    return denominations.reduce((acc, curr) => ({ ...acc, [curr.value]: '' }), {})
  })

  const totals = useMemo(() => {
    const details = denominations.map(d => {
      const count = parseInt(counts[d.value]) || 0
      return { ...d, count, total: count * d.value }
    })
    const grandTotal = details.reduce((sum, d) => sum + d.total, 0)
    return { details, grandTotal }
  }, [counts])

  const handleReset = () => {
    setCounts(denominations.reduce((acc, curr) => ({ ...acc, [curr.value]: '' }), {}))
  }

  const handleSave = () => {
    localStorage.setItem('taka_calculator_counts', JSON.stringify(counts))
    toast.success('হিসাব সেইভ করা হয়েছে!')
  }

  const handleDelete = () => {
    localStorage.removeItem('taka_calculator_counts')
    handleReset()
    toast.success('সেইভ করা হিসাব ডিলিট করা হয়েছে!')
  }

  const formatBn = (num) => new Intl.NumberFormat('bn-BD').format(num)
  const totalNotes = totals.details.reduce((sum, d) => sum + d.count, 0)

  const actionBtn = (color, border, bg) => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5,
    minHeight: 38, padding: '8px 12px', borderRadius: 10,
    background: bg, color, border: `1.5px solid ${border}`,
    fontSize: 12.5, fontWeight: 700, fontFamily: FONT, cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    transition: 'background 0.15s, border-color 0.15s',
  })

  return (
    <>
      <style>{`
        .cash-input:focus {
          border-color: #10b981 !important;
          background: #fff !important;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.15);
        }
        .cash-input::placeholder { color: #cbd5e1; }
        .cash-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
      `}</style>

      <div style={{
        background: '#fff', borderRadius: 18, border: '1px solid #e6edf5',
        boxShadow: '0 2px 12px rgba(13,31,60,0.06)',
        padding: 'clamp(14px,3.5vw,18px)', height: '100%',
        display: 'flex', flexDirection: 'column',
        boxSizing: 'border-box', minWidth: 0, position: 'relative', overflow: 'hidden',
      }}>
        <div aria-hidden="true" style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 3,
          background: `linear-gradient(90deg, ${NAVY}, ${EMERALD} 60%, ${GOLD})`,
        }} />

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 10, flexWrap: 'wrap', marginBottom: 14, marginTop: 2, minWidth: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12, flexShrink: 0,
              background: 'linear-gradient(135deg,#0d1f3c,#123a6e)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 6px 16px rgba(13,31,60,0.25)',
            }}>
              <MdCalculate style={{ color: '#6ee7b7', fontSize: 22 }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: NAVY, fontFamily: FONT, lineHeight: 1.3 }}>
                টাকা ক্যালকুলেটর
              </h3>
              <p style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: FONT, lineHeight: 1.45 }}>
                নোটের সংখ্যা লিখলেই মোট হিসাব
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="cash-btn"
              onClick={handleSave}
              title="সেইভ করুন"
              style={actionBtn(EMERALD, '#a7f3d0', '#ecfdf5')}
              onMouseEnter={e => { e.currentTarget.style.background = '#d1fae5' }}
              onMouseLeave={e => { e.currentTarget.style.background = '#ecfdf5' }}
            >
              <MdSave style={{ fontSize: 16 }} /> সেইভ
            </button>
            <button
              type="button"
              className="cash-btn"
              onClick={handleDelete}
              title="ডিলিট করুন"
              style={actionBtn('#dc2626', '#fecaca', '#fff')}
              onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2' }}
              onMouseLeave={e => { e.currentTarget.style.background = '#fff' }}
            >
              <MdDeleteOutline style={{ fontSize: 16 }} /> ডিলিট
            </button>
            <button
              type="button"
              className="cash-btn"
              onClick={handleReset}
              title="মুছে ফেলুন"
              style={actionBtn('#475569', '#dbe5f0', '#fff')}
              onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = NAVY }}
              onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = '#475569' }}
            >
              <MdRestartAlt style={{ fontSize: 16 }} /> রিসেট
            </button>
          </div>
        </div>

        {/* Denomination rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 0 }}>
          {totals.details.map(d => {
            const active = d.count > 0
            return (
              <div key={d.value} style={{
                display: 'flex', alignItems: 'center', gap: 9, minWidth: 0,
                background: active ? '#f0fdf9' : '#f8fafc',
                padding: '7px 10px', borderRadius: 13, boxSizing: 'border-box',
                border: `1px solid ${active ? '#a7f3d0' : '#eef2f7'}`,
                transition: 'background 0.2s, border-color 0.2s',
              }}>
                <span style={{
                  fontSize: 13, fontWeight: 700, fontFamily: FONT, whiteSpace: 'nowrap',
                  color: active ? '#065f46' : NAVY,
                  background: active ? '#d1fae5' : '#e8eef6',
                  border: `1px solid ${active ? '#a7f3d0' : '#dbe5f0'}`,
                  borderRadius: 9, padding: '6px 0', width: 76, textAlign: 'center',
                  flexShrink: 0, lineHeight: 1.4, boxSizing: 'border-box',
                }}>
                  {d.label}
                </span>
                <span aria-hidden="true" style={{ fontSize: 14, color: '#94a3b8', flexShrink: 0 }}>×</span>
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={counts[d.value]}
                  onChange={e => setCounts(prev => ({ ...prev, [d.value]: e.target.value }))}
                  placeholder="০"
                  aria-label={`${d.label} নোটের সংখ্যা`}
                  className="cash-input"
                  style={{
                    width: 68, minHeight: 48, boxSizing: 'border-box', flexShrink: 0,
                    border: `1.5px solid ${active ? '#6ee7b7' : '#dbe5f0'}`,
                    borderRadius: 11, padding: '10px 6px',
                    fontSize: 16, fontWeight: 800, textAlign: 'center',
                    color: NAVY, outline: 'none',
                    background: active ? '#ecfdf5' : '#fff',
                    fontFamily: FONT,
                    transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
                  }}
                />
                <span aria-hidden="true" style={{ fontSize: 14, color: '#94a3b8', flexShrink: 0 }}>=</span>
                <span style={{
                  flex: 1, minWidth: 0, textAlign: 'right', overflowWrap: 'anywhere',
                  fontSize: 15, fontWeight: 800, fontFamily: FONT, lineHeight: 1.35,
                  color: active ? NAVY : '#cbd5e1',
                }}>
                  {formatBn(d.total)} <span style={{ color: active ? EMERALD : '#cbd5e1' }}>৳</span>
                </span>
              </div>
            )
          })}
        </div>

        {/* Grand total */}
        <div style={{
          position: 'relative', overflow: 'hidden',
          marginTop: 14, padding: '15px 16px', borderRadius: 16,
          background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 60%,#0a2e2a 135%)',
          color: '#fff', display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', gap: 12, flexWrap: 'wrap',
          boxShadow: '0 12px 26px rgba(10,22,40,0.3)',
          boxSizing: 'border-box', minWidth: 0,
        }}>
          <div aria-hidden="true" style={{
            position: 'absolute', left: 0, right: 0, top: 0, height: 2,
            background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          }} />
          <div aria-hidden="true" style={{
            position: 'absolute', top: -50, right: -30, width: 140, height: 140, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(16,185,129,0.25), transparent 70%)',
            pointerEvents: 'none',
          }} />
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12, flexShrink: 0,
              background: 'rgba(217,192,122,0.14)', border: '1px solid rgba(217,192,122,0.45)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MdOutlinePayments style={{ color: '#f5d08a', fontSize: 23 }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, fontFamily: FONT, lineHeight: 1.35 }}>মোট টাকা</div>
              <div style={{ fontSize: 11.5, color: 'rgba(203,225,219,0.8)', fontFamily: FONT, lineHeight: 1.45 }}>
                মোট নোট: {formatBn(totalNotes)}টি
              </div>
            </div>
          </div>
          <div style={{ position: 'relative', textAlign: 'right', minWidth: 0 }}>
            <span style={{ fontSize: 'clamp(22px,6vw,27px)', fontWeight: 900, color: '#f5d08a', lineHeight: 1.15, overflowWrap: 'anywhere' }}>
              {formatBn(totals.grandTotal)}
            </span>
            <span style={{ fontSize: 15, marginLeft: 5, color: '#6ee7b7', fontWeight: 800 }}>৳</span>
          </div>
        </div>
      </div>
    </>
  )
}

export default CashCalculator
