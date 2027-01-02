import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useVOGroups } from '../hooks/useVOGroups'
import { getDaysOverdue, formatDate, formatMoney } from '../lib/memberFormat'
import {
  MdArrowBack, MdWarning, MdGroups, MdPeople,
  MdPhone, MdAttachMoney, MdCalendarToday,
  MdExpandMore, MdExpandLess, MdRefresh, MdChevronRight, MdVerified
} from 'react-icons/md'
import BrandEmblem from '../components/BrandEmblem'

// ডিজাইন: নেভি + এমেরাল্ড + গোল্ড প্রফেশনাল থিম; সব spacing inline
// (global * {margin:0;padding:0} Tailwind spacing utility মেরে ফেলে)।
const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const NAVY_DEEP = '#0a1628'
const EMERALD = '#059669'
const GOLD = '#d9c07a'
const SLATE = '#64748b'
const BORDER = '#e6edf5'

// ── Overdue severity (অর্থ আগের মতোই, রঙ নরম টিন্টে) ────
const getOverdueSeverity = (days) => {
  if (!days) return null
  if (days >= 15) return { bg: '#fef2f2', border: '#fecaca', text: '#991b1b', label: 'জরুরি' }
  if (days >= 10) return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'গুরুতর' }
  if (days >= 5) return { bg: '#fffbeb', border: '#fde68a', text: '#b45309', label: 'মনোযোগ দিন' }
  return { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'সামান্য' }
}

const chipStyle = (bg, color, border) => ({
  display: 'inline-flex', alignItems: 'center', gap: 3,
  background: bg, color, border: `1px solid ${border}`,
  fontSize: 10.5, fontWeight: 700, borderRadius: 20,
  padding: '2px 8px', fontFamily: FONT, lineHeight: 1.5, whiteSpace: 'nowrap',
})

const metaStyle = {
  fontSize: 12, color: SLATE, display: 'inline-flex',
  alignItems: 'center', gap: 3, fontFamily: FONT,
}

// ── Single due member row ───────────────────────────────
const DueMemberRow = ({ member }) => {
  const days = getDaysOverdue(member.loan_payment_date)
  const sev = getOverdueSeverity(days)

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 11,
      padding: '12px 16px', borderBottom: '1px solid #f1f5f9',
      background: days >= 30 ? '#fffafa' : '#fff',
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 12, flexShrink: 0,
        background: '#eef3f9', border: '1px solid #dbe5f0',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, fontWeight: 800, color: NAVY, fontFamily: FONT,
      }}>
        {(member.full_name || '').trim().charAt(0) || 'স'}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: NAVY, fontFamily: FONT, lineHeight: 1.35 }}>
            {member.full_name}
          </span>
          {member.is_confirmed && (
            <span style={chipStyle('#ecfdf5', EMERALD, '#a7f3d0')}>
              <MdVerified style={{ fontSize: 11 }} /> নিশ্চিত
            </span>
          )}
          {member.is_called && (
            <span style={chipStyle('#eef3f9', NAVY, '#cbd8ea')}>কল হয়েছে</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 3, flexWrap: 'wrap' }}>
          {member.phone_number && (
            <span style={metaStyle}>
              <MdPhone style={{ fontSize: 12, color: '#94a3b8' }} />{member.phone_number}
            </span>
          )}
          <span style={metaStyle}>
            <MdCalendarToday style={{ fontSize: 12, color: '#94a3b8' }} />{formatDate(member.loan_payment_date)}
          </span>
          {member.loan_amount && (
            <span style={{ ...metaStyle, fontWeight: 700, color: '#475569' }}>
              <MdAttachMoney style={{ fontSize: 12, color: EMERALD }} />{formatMoney(member.loan_amount)}
            </span>
          )}
        </div>
      </div>
      {/* Days overdue badge */}
      {days && sev && (
        <div style={{
          background: sev.bg, border: `1px solid ${sev.border}`, color: sev.text,
          borderRadius: 12, padding: '6px 10px', textAlign: 'center',
          flexShrink: 0, minWidth: 58,
        }}>
          <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>{days}</div>
          <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: FONT, opacity: 0.85 }}>দিন পূর্বে</div>
        </div>
      )}
    </div>
  )
}

// ── VO accordion card ───────────────────────────────────
const VODueCard = ({ vo, members, idx, navigateToVO }) => {
  const [expanded, setExpanded] = useState(false)

  const sorted = useMemo(() =>
    [...members].sort((a, b) => {
      const da = getDaysOverdue(a.loan_payment_date) || 0
      const db = getDaysOverdue(b.loan_payment_date) || 0
      return db - da  // most overdue first
    }),
    [members]
  )

  const maxDays = sorted.length > 0 ? (getDaysOverdue(sorted[0].loan_payment_date) || 0) : 0
  const sev = getOverdueSeverity(maxDays)

  return (
    <div style={{
      background: '#fff', borderRadius: 18, overflow: 'hidden',
      border: `1px solid ${BORDER}`,
      boxShadow: '0 2px 12px rgba(13,31,60,0.06)',
      animation: `slideUp 0.35s ease-out ${idx * 0.06}s both`,
    }}>
      {/* VO Header */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 16px', cursor: 'pointer', position: 'relative',
          background: expanded ? '#f8fafc' : '#fff',
        }}
        onClick={() => setExpanded(e => !e)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(v => !v) } }}
      >
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
          background: `linear-gradient(180deg, #dc2626, ${GOLD})`,
        }} />
        <div style={{
          width: 42, height: 42, borderRadius: 12, flexShrink: 0,
          background: `linear-gradient(135deg, ${NAVY}, #123a6e)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(13,31,60,0.25)',
        }}>
          <MdGroups style={{ color: '#6ee7b7', fontSize: 22 }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 15.5, fontWeight: 800, color: NAVY, fontFamily: FONT, lineHeight: 1.3 }}>
            ভিও নং- {String(vo.vo_number).padStart(2, '0')}
          </p>
          {vo.vo_name && (
            <p style={{ fontSize: 12, color: SLATE, fontFamily: FONT, marginTop: 1 }}>{vo.vo_name}</p>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
          <div style={{
            background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 20,
            padding: '3px 10px', display: 'flex', alignItems: 'center', gap: 5,
          }}>
            <MdWarning style={{ color: '#dc2626', fontSize: 13 }} />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#b91c1c', fontFamily: FONT }}>
              {members.length} জন
            </span>
          </div>
          {maxDays > 0 && sev && (
            <div style={{
              background: sev.bg, border: `1px solid ${sev.border}`, borderRadius: 20,
              padding: '2px 8px', fontSize: 10, fontWeight: 700, color: sev.text, fontFamily: FONT,
            }}>
              max {maxDays} দিন
            </div>
          )}
        </div>
        <div style={{
          width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
          background: '#f1f5f9', border: `1px solid ${BORDER}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: SLATE, transition: 'transform 0.25s',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
        }}>
          <MdExpandMore style={{ fontSize: 19 }} />
        </div>
      </div>

      {/* Action bar */}
      <div style={{ display: 'flex', borderTop: '1px solid #f1f5f9' }}>
        <button
          onClick={() => navigateToVO(vo.vo_number)}
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            padding: '11px 8px', border: 'none', background: '#fafbfc',
            color: EMERALD, fontSize: 13, fontWeight: 700, fontFamily: FONT,
            cursor: 'pointer', transition: 'background 0.15s', minHeight: 44,
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#ecfdf5'}
          onMouseLeave={e => e.currentTarget.style.background = '#fafbfc'}
        >
          <MdChevronRight style={{ fontSize: 17 }} />
          এই ভিও-তে যান
        </button>
        <button
          onClick={() => setExpanded(e => !e)}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            padding: '11px 16px', border: 'none', borderLeft: '1px solid #f1f5f9',
            background: '#fafbfc', color: SLATE, fontSize: 12, fontWeight: 600,
            fontFamily: FONT, cursor: 'pointer', transition: 'background 0.15s', minHeight: 44,
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#f1f5f9'}
          onMouseLeave={e => e.currentTarget.style.background = '#fafbfc'}
        >
          {expanded
            ? <><MdExpandLess style={{ fontSize: 16 }} />লুকান</>
            : <><MdExpandMore style={{ fontSize: 16 }} />দেখুন</>}
        </button>
      </div>

      {/* Member list (expanded) */}
      {expanded && (
        <div style={{ borderTop: '1px solid #f1f5f9' }}>
          {sorted.map(m => <DueMemberRow key={m.id} member={m} />)}
        </div>
      )}
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────
const DueReportPage = () => {
  const navigate = useNavigate()
  const { voGroups, disabledVoNumbers } = useVOGroups()
  const [dueMembers, setDueMembers] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchDueMembers = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('is_due', true)
        .order('loan_payment_date', { ascending: true })

      if (error) throw error
      setDueMembers(data || [])
    } catch (err) {
      console.error('Due members fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDueMembers() }, [fetchDueMembers])

  // Group by VO number
  const byVO = useMemo(() => {
    const activeMembers = dueMembers.filter(m => !disabledVoNumbers.includes(m.vo_number))
    const map = {}
    activeMembers.forEach(m => {
      if (!map[m.vo_number]) map[m.vo_number] = []
      map[m.vo_number].push(m)
    })
    // Sort VOs by count descending
    return Object.entries(map)
      .sort(([, a], [, b]) => b.length - a.length)
      .map(([voNum, members]) => ({
        voNum: parseInt(voNum),
        members,
        vo: voGroups.find(v => v.vo_number === parseInt(voNum)),
      }))
  }, [dueMembers, voGroups, disabledVoNumbers])

  // Overall stats
  const criticalCount = useMemo(() =>
    dueMembers.filter(m => (getDaysOverdue(m.loan_payment_date) || 0) >= 30).length,
    [dueMembers]
  )

  const summaryCards = [
    { icon: MdPeople, label: 'মোট বকেয়া', value: dueMembers.length, accent: '#fca5a5' },
    { icon: MdWarning, label: '15+ দিন বকেয়া', value: criticalCount, accent: '#fbbf24' },
    { icon: MdGroups, label: 'আক্রান্ত ভিও', value: byVO.length, accent: '#34d399' },
  ]

  return (
    <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* ── Navy header banner ── */}
      <div style={{
        position: 'relative', overflow: 'hidden',
        background: `linear-gradient(120deg, ${NAVY_DEEP} 0%, ${NAVY} 55%, #0a2e2a 130%)`,
        borderRadius: 20, padding: 'clamp(16px, 4vw, 24px)',
        marginBottom: 18, boxSizing: 'border-box',
        boxShadow: '0 14px 34px rgba(8,20,38,0.32)',
        animation: 'slideUp 0.4s ease-out both',
      }}>
        <div aria-hidden="true" style={{
          position: 'absolute', top: -60, right: -40, width: 220, height: 220,
          borderRadius: '50%', pointerEvents: 'none',
          background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)',
        }} />
        <div aria-hidden="true" style={{
          position: 'absolute', bottom: -70, left: '30%', width: 200, height: 200,
          borderRadius: '50%', pointerEvents: 'none',
          background: 'radial-gradient(circle, rgba(217,192,122,0.14), transparent 70%)',
        }} />
        <div aria-hidden="true" style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: 2,
          background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 13, flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/dashboard')}
              title="ড্যাশবোর্ডে ফিরুন"
              aria-label="ড্যাশবোর্ডে ফিরুন"
              style={{
                width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#fff',
              }}
            >
              <MdArrowBack style={{ fontSize: 20 }} />
            </button>
            <BrandEmblem size={48} variant="topbar" />
            <div style={{ flex: '1 1 170px', minWidth: 0 }}>
              <h1 style={{ fontSize: 'clamp(18px, 5vw, 22px)', fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.3 }}>
                বকেয়া সদস্য রিপোর্ট
              </h1>
              <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>
                ভিও-ভিত্তিক বকেয়া বিশ্লেষণ
              </p>
            </div>
            <button
              id="refresh-due-btn"
              onClick={fetchDueMembers}
              disabled={loading}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '9px 15px', minHeight: 42, borderRadius: 12,
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.18)',
                color: loading ? 'rgba(255,255,255,0.55)' : '#fff',
                fontSize: 13, fontWeight: 700, fontFamily: FONT,
                cursor: loading ? 'default' : 'pointer', flexShrink: 0,
              }}
            >
              <MdRefresh className={loading ? 'spinner' : ''} style={{ fontSize: 17, color: '#6ee7b7' }} />
              রিফ্রেশ
            </button>
          </div>

          {/* Summary chips */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            {summaryCards.map(({ icon: IC, label, value, accent }) => (
              <div key={label} style={{
                flex: '1 1 92px', minWidth: 92, boxSizing: 'border-box',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: 14, padding: '10px 12px', textAlign: 'center',
              }}>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  fontSize: 21, fontWeight: 800, color: '#fff', lineHeight: 1.15, fontFamily: FONT,
                }}>
                  <IC style={{ fontSize: 17, color: accent }} />
                  {loading ? '…' : value}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontFamily: FONT, marginTop: 2, lineHeight: 1.4 }}>
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Loading skeletons */}
      {loading && (
        <div style={{ display: 'grid', gap: 14 }}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 100, borderRadius: 18 }} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && dueMembers.length === 0 && (
        <div style={{
          background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 20,
          padding: '56px 20px', textAlign: 'center',
          boxShadow: '0 2px 12px rgba(13,31,60,0.05)',
          animation: 'slideUp 0.4s ease-out both',
        }}>
          <div style={{
            width: 76, height: 76, borderRadius: '50%', margin: '0 auto 16px',
            background: '#ecfdf5', border: '2px solid #a7f3d0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <MdPeople style={{ fontSize: 36, color: EMERALD }} />
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, fontFamily: FONT, marginBottom: 6 }}>
            কোনো বকেয়া সদস্য নেই!
          </h3>
          <p style={{ fontSize: 13.5, color: SLATE, fontFamily: FONT }}>
            সব সদস্যের ঋণ পরিশোধ করা আছে।
          </p>
        </div>
      )}

      {/* VO Accordion Cards */}
      {!loading && byVO.length > 0 && (
        <>
          {/* Section label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 10, flexShrink: 0,
              background: `linear-gradient(135deg, ${NAVY}, #123a6e)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MdGroups style={{ color: '#6ee7b7', fontSize: 17 }} />
            </div>
            <p style={{ fontSize: 14, fontWeight: 800, color: NAVY, fontFamily: FONT }}>
              ভিও-ভিত্তিক তালিকা
            </p>
            <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${GOLD}88, ${BORDER})` }} />
          </div>

          <div style={{ display: 'grid', gap: 14 }}>
            {byVO.map(({ voNum, members, vo }, idx) => (
              <VODueCard
                key={voNum}
                vo={vo || { vo_number: voNum, vo_name: null }}
                members={members}
                idx={idx}
                navigateToVO={(n) => navigate(`/vo/${n}`)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default DueReportPage
