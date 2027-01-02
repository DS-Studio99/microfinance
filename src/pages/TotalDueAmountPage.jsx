import React, { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { MdArrowBack, MdWarning, MdRefresh, MdGroups, MdAttachMoney, MdPeople, MdPhone } from 'react-icons/md'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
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

const TotalDueAmountPage = () => {
  const navigate = useNavigate()
  const [dueMembers, setDueMembers] = useState([])
  const [voGroups, setVoGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedVO, setSelectedVO] = useState('all')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [membersRes, voRes] = await Promise.all([
        supabase
          .from('members')
          .select('id, full_name, vo_number, loan_amount, extra_amount, phone_number, village')
          .gt('extra_amount', 0)
          .order('vo_number', { ascending: true }),
        supabase
          .from('vo_groups')
          .select('*')
          .order('vo_number', { ascending: true })
      ])

      if (membersRes.error) throw membersRes.error
      if (voRes.error) throw voRes.error

      const members = membersRes.data || []
      setDueMembers(members)
      setVoGroups(voRes.data || [])
    } catch (err) {
      toast.error('তথ্য লোড করতে ব্যর্থ হয়েছে')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const disabledNums = voGroups.filter(v => v.is_disabled).map(v => v.vo_number)
  const activeDueMembers = dueMembers.filter(m => !disabledNums.includes(m.vo_number))

  const filtered = selectedVO === 'all'
    ? activeDueMembers
    : activeDueMembers.filter(m => String(m.vo_number) === selectedVO)

  const filteredTotal = filtered.reduce((sum, m) => sum + (m.extra_amount || 0), 0)

  // Group by VO
  const grouped = filtered.reduce((acc, m) => {
    const key = m.vo_number
    if (!acc[key]) acc[key] = []
    acc[key].push(m)
    return acc
  }, {})

  const getVOName = (num) => {
    const vo = voGroups.find(v => v.vo_number === num)
    return vo ? vo.vo_name : `ভিও ${num}`
  }

  const filterChipStyle = (active) => ({
    padding: '8px 15px', minHeight: 40, borderRadius: 20,
    fontSize: 12.5, fontWeight: 700, fontFamily: FONT,
    cursor: 'pointer', transition: 'all 0.18s',
    background: active ? `linear-gradient(135deg, ${NAVY}, #123a6e)` : '#fff',
    color: active ? '#fff' : SLATE,
    border: active ? '1.5px solid transparent' : '1.5px solid #dbe5f0',
    boxShadow: active ? '0 6px 16px rgba(13,31,60,0.28)' : '0 2px 8px rgba(13,31,60,0.04)',
  })

  return (
    <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* ── Navy header banner with total amount ── */}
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
                টোটাল বাকি পাওনা
              </h1>
              <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>
                মোট {dueMembers.length} জন সদস্যের বকেয়া রয়েছে
              </p>
            </div>
            <button
              onClick={fetchData}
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

          {/* Total amount + summary chips */}
          <div style={{
            display: 'flex', alignItems: 'stretch', gap: 10, flexWrap: 'wrap', marginTop: 16,
          }}>
            <div style={{
              flex: '2 1 220px', minWidth: 0, boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 16, padding: '13px 16px',
              display: 'flex', alignItems: 'center', gap: 13,
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: 13, flexShrink: 0,
                background: 'rgba(217,192,122,0.16)', border: `1px solid ${GOLD}55`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <MdAttachMoney style={{ color: '#f5d08a', fontSize: 24 }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, lineHeight: 1.45 }}>
                  {selectedVO === 'all' ? 'সর্বমোট বকেয়া পরিমাণ' : `ভিও ${selectedVO} - বকেয়া পরিমাণ`}
                </p>
                <p style={{
                  fontSize: 'clamp(24px, 7vw, 30px)', fontWeight: 800, color: '#fff',
                  lineHeight: 1.2, fontFamily: FONT, overflowWrap: 'anywhere',
                }}>
                  ৳ {loading ? '…' : filteredTotal.toLocaleString('bn-BD')}
                </p>
              </div>
            </div>
            <div style={{
              flex: '1 1 110px', minWidth: 110, boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 16, padding: '13px 12px', textAlign: 'center',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 21, fontWeight: 800, color: '#fff', lineHeight: 1.15, fontFamily: FONT,
              }}>
                <MdPeople style={{ fontSize: 17, color: '#fca5a5' }} />
                {loading ? '…' : `${filtered.length} জন`}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontFamily: FONT, marginTop: 2 }}>
                বকেয়া সদস্য
              </div>
            </div>
            <div style={{
              flex: '1 1 110px', minWidth: 110, boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 16, padding: '13px 12px', textAlign: 'center',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 21, fontWeight: 800, color: '#fff', lineHeight: 1.15, fontFamily: FONT,
              }}>
                <MdGroups style={{ fontSize: 17, color: '#34d399' }} />
                {loading ? '…' : Object.keys(grouped).length}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontFamily: FONT, marginTop: 2 }}>
                ভিও গ্রুপ
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* VO Filter chips */}
      <div style={{
        display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16,
        animation: 'slideUp 0.4s ease-out 0.12s both',
      }}>
        <button style={filterChipStyle(selectedVO === 'all')} onClick={() => setSelectedVO('all')}>
          সব ভিও ({dueMembers.length})
        </button>
        {Object.keys(grouped).map(voNum => (
          <button
            key={voNum}
            style={filterChipStyle(selectedVO === voNum)}
            onClick={() => setSelectedVO(voNum)}
          >
            {getVOName(parseInt(voNum))} ({grouped[voNum].length})
          </button>
        ))}
      </div>

      {/* Member List */}
      {loading ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 110, borderRadius: 18 }} />
          ))}
          <p style={{ textAlign: 'center', color: SLATE, fontSize: 13.5, fontFamily: FONT, marginTop: 4 }}>
            তথ্য লোড হচ্ছে...
          </p>
        </div>
      ) : filtered.length === 0 ? (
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
            <MdWarning style={{ fontSize: 36, color: EMERALD }} />
          </div>
          <p style={{ fontSize: 15, fontWeight: 700, color: NAVY, fontFamily: FONT }}>
            কোনো বকেয়া সদস্য পাওয়া যায়নি
          </p>
        </div>
      ) : (
        Object.entries(grouped).map(([voNum, members], sectionIdx) => (
          <div key={voNum} style={{
            background: '#fff', borderRadius: 18, overflow: 'hidden',
            border: `1px solid ${BORDER}`, marginBottom: 14,
            boxShadow: '0 2px 12px rgba(13,31,60,0.06)',
            animation: `slideUp 0.35s ease-out ${sectionIdx * 0.06}s both`,
          }}>
            {/* VO section header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 10, flexWrap: 'wrap', padding: '13px 16px',
              background: '#f8fafc', borderBottom: '1px solid #f1f5f9',
              position: 'relative',
            }}>
              <div style={{
                position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
                background: `linear-gradient(180deg, #dc2626, ${GOLD})`,
              }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 11, flexShrink: 0,
                  background: `linear-gradient(135deg, ${NAVY}, #123a6e)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <MdGroups style={{ color: '#6ee7b7', fontSize: 19 }} />
                </div>
                <span style={{ fontWeight: 800, color: NAVY, fontFamily: FONT, fontSize: 14.5, lineHeight: 1.35 }}>
                  {getVOName(parseInt(voNum))}
                </span>
                <span style={{
                  background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c',
                  borderRadius: 20, padding: '2px 9px', fontSize: 11, fontWeight: 700, fontFamily: FONT,
                }}>
                  {members.length} জন
                </span>
              </div>
              <span style={{ fontWeight: 800, color: '#b91c1c', fontSize: 15.5, fontFamily: FONT }}>
                ৳ {members.reduce((s, m) => s + (m.extra_amount || 0), 0).toLocaleString('bn-BD')}
              </span>
            </div>

            {/* Members */}
            <div>
              {members.map((m) => (
                <div key={m.id} style={{
                  display: 'flex', alignItems: 'center', gap: 11,
                  padding: '12px 16px', borderBottom: '1px solid #f1f5f9',
                  background: '#fff',
                }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                    background: '#eef3f9', border: '1px solid #dbe5f0',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, fontWeight: 800, color: NAVY, fontFamily: FONT,
                  }}>
                    {(m.full_name || '').trim().charAt(0) || 'স'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 700, color: NAVY, fontSize: 14, fontFamily: FONT, lineHeight: 1.35 }}>
                      {m.full_name}
                    </p>
                    <p style={{
                      fontSize: 12, color: SLATE, fontFamily: FONT, marginTop: 2,
                      display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap',
                    }}>
                      {m.village && <span>{m.village} •</span>}
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <MdPhone style={{ fontSize: 11, color: '#94a3b8' }} />
                        {m.phone_number || 'ফোন নম্বর নেই'}
                      </span>
                    </p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <p style={{ fontWeight: 800, color: '#b91c1c', fontSize: 16, lineHeight: 1.2, fontFamily: FONT }}>
                      ৳ {(m.extra_amount || 0).toLocaleString('bn-BD')}
                    </p>
                    <span style={{
                      display: 'inline-block', marginTop: 3,
                      background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626',
                      borderRadius: 20, padding: '2px 8px', fontSize: 10, fontWeight: 700, fontFamily: FONT,
                    }}>
                      বকেয়া
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

export default TotalDueAmountPage
