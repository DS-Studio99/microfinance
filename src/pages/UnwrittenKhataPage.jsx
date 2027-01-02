import React, { useState } from 'react'
import {
  MdBook, MdBookmarkAdd, MdPhone, MdCheckCircle, MdGroups,
  MdArrowBack, MdSearch, MdClose, MdExpandMore, MdCalendarToday
} from 'react-icons/md'
import { useNavigate } from 'react-router-dom'
import { useCollections } from '../hooks/useCollections'
import BrandEmblem from '../components/BrandEmblem'
import { DHAKA_TIME_ZONE } from '../lib/date'

/**
 * Unwritten khata — professional navy/emerald redesign. Visual layer
 * only: the collections hook, VO grouping/expand state and the
 * "বই লেখা হয়েছে" update are unchanged. The search box is a
 * client-side filter over the already-loaded list.
 *
 * Spacing is inline style throughout: the unlayered global reset in
 * index.css (`* { margin:0; padding:0 }`) silently kills Tailwind
 * padding/margin utilities.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const UnwrittenKhataPage = () => {
  const navigate = useNavigate()
  const { unwrittenKhataByVO, unwrittenKhataCount, loading, updateKhataStatus } = useCollections()
  const [expandedVO, setExpandedVO] = useState(null)
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const matchesQuery = (vo, c) => {
    if (!q) return true
    const m = c.members || {}
    return [m.full_name, m.member_number, c.bkash_number, vo]
      .some(v => String(v ?? '').toLowerCase().includes(q))
  }

  const voNumbers = Object.keys(unwrittenKhataByVO)
    .sort((a, b) => Number(a) - Number(b))
    .filter(vo => unwrittenKhataByVO[vo].some(c => matchesQuery(vo, c)))

  const visibleCount = voNumbers.reduce(
    (sum, vo) => sum + unwrittenKhataByVO[vo].filter(c => matchesQuery(vo, c)).length, 0
  )

  return (
    <>
      <style>{`
        .khata-search:focus-within {
          border-color: #10b981 !important;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.15);
        }
        .khata-search input::placeholder { color: #94a3b8; }
        .khata-btn:focus-visible, .khata-vo-head:focus-visible {
          outline: 2px solid #10b981; outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .khata-rise { animation: none !important; }
        }
      `}</style>

      <div className="page-enter" style={{ maxWidth: 800, margin: '0 auto', paddingBottom: 48, boxSizing: 'border-box', minWidth: 0 }}>
        {/* ── Header banner ── */}
        <div className="khata-rise" style={{
          position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
          borderRadius: 20, padding: 'clamp(16px,4vw,24px)',
          marginBottom: 16,
          boxShadow: '0 14px 34px rgba(8,20,38,0.28)',
          boxSizing: 'border-box', minWidth: 0,
          animation: 'slideUp 0.4s ease-out both',
        }}>
          <div aria-hidden="true" style={{
            position: 'absolute', left: 0, right: 0, bottom: 0, height: 2,
            background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          }} />
          <div aria-hidden="true" style={{
            position: 'absolute', top: -70, right: -50, width: 200, height: 200, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)',
            pointerEvents: 'none',
          }} />
          <div style={{
            position: 'relative', display: 'flex', alignItems: 'center', gap: 14,
            flexWrap: 'wrap', minWidth: 0,
          }}>
            <button
              type="button"
              className="khata-btn"
              onClick={() => navigate(-1)}
              aria-label="ফিরে যান"
              style={{
                width: 42, height: 42, borderRadius: 12, flexShrink: 0, padding: 0,
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <MdArrowBack style={{ fontSize: 21, color: '#e2e8f0' }} />
            </button>
            <BrandEmblem size={54} variant="topbar" />
            <div style={{ flex: '1 1 170px', minWidth: 0 }}>
              <h1 style={{
                fontSize: 'clamp(19px,5vw,23px)', fontWeight: 800, color: '#f8fafc',
                fontFamily: FONT, lineHeight: 1.3,
                display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap',
              }}>
                বই লেখা হয়নি এমন সদস্য
                <MdBook style={{ fontSize: 20, color: '#f5d08a', flexShrink: 0 }} />
              </h1>
              <p style={{ fontSize: 13, color: 'rgba(203,225,219,0.85)', fontFamily: FONT, marginTop: 3, lineHeight: 1.55 }}>
                টাকা দিয়েছেন কিন্তু বইয়ে এন্ট্রি হয়নি
              </p>
            </div>
            {/* Summary badge */}
            <div style={{
              background: 'rgba(217,192,122,0.14)',
              border: '1px solid rgba(217,192,122,0.45)',
              borderRadius: 14, padding: '9px 16px',
              display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
            }}>
              <MdBook style={{ color: '#f5d08a', fontSize: 19 }} />
              <span style={{ color: '#fff', fontWeight: 800, fontSize: 20, lineHeight: 1.1 }}>
                {loading ? '...' : unwrittenKhataCount}
              </span>
              <span style={{ color: 'rgba(255,255,255,0.78)', fontSize: 12, fontFamily: FONT }}>জন বাকি</span>
            </div>
          </div>
        </div>

        {/* ── Search ── */}
        {!loading && unwrittenKhataCount > 0 && (
          <div
            className="khata-search"
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              background: '#fff', border: '1.5px solid #dbe5f0', borderRadius: 14,
              padding: '4px 6px 4px 14px', marginBottom: 14,
              boxShadow: '0 2px 10px rgba(13,31,60,0.05)',
              boxSizing: 'border-box', minWidth: 0,
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
          >
            <MdSearch style={{ fontSize: 21, color: EMERALD, flexShrink: 0 }} />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="নাম, সদস্য নং, মোবাইল বা ভিও দিয়ে খুঁজুন..."
              aria-label="সদস্য খুঁজুন"
              style={{
                flex: 1, minWidth: 0, minHeight: 48, padding: '10px 0',
                border: 'none', outline: 'none', background: 'transparent',
                fontSize: 14.5, fontFamily: FONT, color: '#1e293b',
                boxSizing: 'border-box',
              }}
            />
            {query && (
              <button
                type="button"
                className="khata-btn"
                onClick={() => setQuery('')}
                aria-label="খোঁজ মুছুন"
                style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0, padding: 0,
                  background: '#f1f5f9', border: '1px solid #e2e8f0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <MdClose style={{ fontSize: 18, color: '#64748b' }} />
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 72, borderRadius: 18 }} />)}
          </div>
        ) : unwrittenKhataCount === 0 ? (
          <div style={{
            background: 'linear-gradient(135deg,#f0fdf4,#ecfdf5)',
            borderRadius: 20, padding: 'clamp(36px,8vw,52px) 20px', textAlign: 'center',
            border: '1.5px solid #a7f3d0', boxSizing: 'border-box',
          }}>
            <div style={{
              width: 76, height: 76, borderRadius: 22, margin: '0 auto 16px',
              background: 'linear-gradient(135deg,#10b981,#059669)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 10px 24px rgba(5,150,105,0.3)',
            }}>
              <MdCheckCircle style={{ fontSize: 40, color: '#fff' }} />
            </div>
            <h3 style={{ fontSize: 18, color: '#065f46', fontFamily: FONT, fontWeight: 800 }}>
              সব বই আপডেট!
            </h3>
            <p style={{ fontSize: 14, color: '#047857', fontFamily: FONT, marginTop: 6, lineHeight: 1.65 }}>
              কোনো বাকি এন্ট্রি নেই। সকল সদস্যের বই লেখা হয়েছে।
            </p>
          </div>
        ) : voNumbers.length === 0 ? (
          <div style={{
            background: '#fff', border: '1px solid #e6edf5', borderRadius: 20,
            boxShadow: '0 2px 12px rgba(13,31,60,0.05)',
            textAlign: 'center', padding: 'clamp(32px,8vw,48px) 20px', boxSizing: 'border-box',
          }}>
            <div style={{
              width: 68, height: 68, borderRadius: 20, margin: '0 auto 14px',
              background: '#e8eef6', border: '1px solid #dbe5f0',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MdSearch style={{ fontSize: 34, color: NAVY }} />
            </div>
            <h3 style={{ fontSize: 16.5, fontWeight: 800, color: NAVY, fontFamily: FONT }}>
              কোনো সদস্য পাওয়া যায়নি
            </h3>
            <p style={{ fontSize: 13.5, color: '#64748b', fontFamily: FONT, marginTop: 6, lineHeight: 1.65 }}>
              অন্য নাম বা নম্বর দিয়ে আবার খুঁজুন
            </p>
          </div>
        ) : (
          <>
            {q && (
              <p style={{ fontSize: 12.5, color: '#64748b', fontFamily: FONT, marginBottom: 10 }}>
                খোঁজে <strong style={{ color: NAVY }}>{visibleCount} জন</strong> সদস্য পাওয়া গেছে
              </p>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {voNumbers.map((vo, vi) => {
                const members = unwrittenKhataByVO[vo].filter(c => matchesQuery(vo, c))
                const isExpanded = q ? true : expandedVO === vo

                return (
                  <div key={vo} className="khata-rise" style={{
                    background: '#fff', borderRadius: 18,
                    border: '1px solid #e6edf5',
                    overflow: 'hidden', boxSizing: 'border-box', minWidth: 0,
                    boxShadow: '0 2px 12px rgba(13,31,60,0.06)',
                    animation: `slideUp 0.45s ease-out ${Math.min(vi, 8) * 0.05}s both`,
                  }}>
                    {/* VO Header - Clickable */}
                    <button
                      type="button"
                      className="khata-vo-head"
                      onClick={() => setExpandedVO(expandedVO === vo ? null : vo)}
                      aria-expanded={isExpanded}
                      style={{
                        width: '100%', boxSizing: 'border-box',
                        background: isExpanded
                          ? 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 60%,#0a2e2a 135%)'
                          : '#fff',
                        border: 'none', cursor: 'pointer',
                        padding: '14px 16px', minHeight: 68,
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                        transition: 'background 0.2s',
                        WebkitTapHighlightColor: 'transparent',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <div style={{
                          width: 44, height: 44, borderRadius: 13, flexShrink: 0,
                          background: isExpanded
                            ? 'rgba(16,185,129,0.16)'
                            : 'linear-gradient(135deg,#0d1f3c,#123a6e)',
                          border: isExpanded ? '1px solid rgba(110,231,183,0.35)' : '1px solid transparent',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <MdGroups style={{ color: '#6ee7b7', fontSize: 23 }} />
                        </div>
                        <div style={{ textAlign: 'left', minWidth: 0 }}>
                          <p style={{
                            fontWeight: 800, fontSize: 15.5, fontFamily: FONT, lineHeight: 1.35,
                            color: isExpanded ? '#f8fafc' : NAVY,
                          }}>
                            ভিও - {String(vo).padStart(2, '0')}
                          </p>
                          <p style={{
                            fontSize: 12.5, fontFamily: FONT, lineHeight: 1.45,
                            color: isExpanded ? 'rgba(203,225,219,0.85)' : '#b45309',
                          }}>
                            {members.length} জনের বই বাকি
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0 }}>
                        <span style={{
                          background: 'rgba(217,192,122,0.16)', color: '#92400e',
                          border: '1px solid rgba(217,192,122,0.55)',
                          borderRadius: 999, padding: '3px 12px',
                          fontSize: 13, fontWeight: 800, lineHeight: 1.6,
                        }}>
                          {members.length}
                        </span>
                        <MdExpandMore style={{
                          fontSize: 24,
                          color: isExpanded ? '#6ee7b7' : '#94a3b8',
                          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.25s',
                        }} />
                      </div>
                    </button>

                    {/* Member List */}
                    {isExpanded && (
                      <div style={{
                        padding: '12px', display: 'flex', flexDirection: 'column', gap: 10,
                        background: '#f8fafc', borderTop: '1px solid #e6edf5',
                        boxSizing: 'border-box',
                      }}>
                        {members.map(c => {
                          const m = c.members || {}
                          const initial = (m.full_name || 'স').trim().charAt(0)
                          return (
                            <div key={c.id} style={{
                              background: '#fff', borderRadius: 14,
                              border: '1px solid #e6edf5',
                              boxShadow: '0 1px 6px rgba(13,31,60,0.04)',
                              padding: '13px 14px', boxSizing: 'border-box', minWidth: 0,
                              display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 11, flex: '1 1 190px', minWidth: 0 }}>
                                <div style={{
                                  width: 44, height: 44, borderRadius: 13, flexShrink: 0,
                                  background: 'linear-gradient(135deg,#0d1f3c,#0a2e2a)',
                                  border: '1px solid rgba(217,192,122,0.4)',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  color: '#f5d08a', fontSize: 18, fontWeight: 800, fontFamily: FONT,
                                }}>
                                  {initial}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <p style={{
                                    fontWeight: 700, fontSize: 14.5, color: NAVY, fontFamily: FONT,
                                    lineHeight: 1.4, overflowWrap: 'anywhere',
                                  }}>
                                    {m.full_name || 'নাম নেই'}
                                  </p>
                                  <p style={{
                                    fontSize: 12, color: '#64748b', fontFamily: FONT, lineHeight: 1.6,
                                    display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap',
                                  }}>
                                    <span>সদস্য নং: #{m.member_number || '--'}</span>
                                    <span aria-hidden="true" style={{ color: '#cbd5e1' }}>•</span>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                      <MdCalendarToday style={{ fontSize: 12, color: '#94a3b8' }} />
                                      {new Date(c.transaction_date).toLocaleDateString('bn-BD', { timeZone: DHAKA_TIME_ZONE })}
                                    </span>
                                    {c.bkash_number && (
                                      <span style={{ color: '#be123c', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                        <MdPhone style={{ fontSize: 12 }} /> {c.bkash_number}
                                      </span>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 'auto', flexWrap: 'wrap' }}>
                                <div style={{ textAlign: 'right', fontFamily: FONT, minWidth: 92 }}>
                                  <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.55 }}>
                                    সঞ্চয়:{' '}
                                    <strong style={{ color: EMERALD, fontSize: 14.5 }}>{c.current_savings} ৳</strong>
                                  </div>
                                  <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.55 }}>
                                    কিস্তি:{' '}
                                    <strong style={{ color: NAVY, fontSize: 14.5 }}>{c.current_installment} ৳</strong>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="khata-btn"
                                  onClick={() => updateKhataStatus(c.id, true)}
                                  style={{
                                    background: 'linear-gradient(135deg,#10b981,#059669)',
                                    color: '#fff', border: 'none', borderRadius: 11,
                                    minHeight: 44, padding: '10px 14px',
                                    fontSize: 12.5, fontWeight: 700, fontFamily: FONT,
                                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center',
                                    justifyContent: 'center', gap: 5,
                                    boxShadow: '0 6px 16px rgba(5,150,105,0.28)',
                                    transition: 'transform 0.15s, box-shadow 0.15s',
                                    flexShrink: 0, WebkitTapHighlightColor: 'transparent',
                                  }}
                                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)' }}
                                  onMouseLeave={e => { e.currentTarget.style.transform = '' }}
                                >
                                  <MdBookmarkAdd style={{ fontSize: 17 }} />
                                  বই লেখা হয়েছে
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default UnwrittenKhataPage
