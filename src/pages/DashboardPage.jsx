import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDashboardStats } from '../hooks/useVOGroups'
import {
  MdPeople, MdGroups, MdToday, MdWarning, MdEvent,
  MdArrowForward, MdRefresh, MdDashboard, MdPendingActions,
  MdCheckCircle, MdAccessTime, MdAttachMoney, MdAddCard, MdBook, MdEditNote, MdSchedule, MdEventAvailable,
  MdCalendarToday, MdDateRange, MdApps, MdAccountBalance, MdSavings, MdMonitorHeart,
} from 'react-icons/md'
import { RiShieldCheckLine } from 'react-icons/ri'
import CashCalculator from '../components/CashCalculator'
import BrandEmblem from '../components/BrandEmblem'
import { bengaliDigits, currentYearDhaka, dhakaHour, DHAKA_TIME_ZONE } from '../lib/date'

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d2b52'
const EMERALD = '#059669'

/* ── Animated number counter ── */
const Counter = ({ target, loading }) => {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (loading) return
    let cur = 0
    const step = Math.max(1, Math.ceil(target / 28))
    const id = setInterval(() => {
      cur += step
      if (cur >= target) { setCount(target); clearInterval(id) }
      else setCount(cur)
    }, 28)
    return () => clearInterval(id)
  }, [target, loading])

  if (loading) return <div className="skeleton" style={{ width: 64, height: 36 }} />
  return <>{count}</>
}

/* ── Shared card shell ── */
const cardShell = (color, delay, onClick) => ({
  background: '#fff',
  borderRadius: 18,
  padding: '16px 16px 14px',
  border: '1px solid #e6edf5',
  cursor: onClick ? 'pointer' : 'default',
  position: 'relative',
  overflow: 'hidden',
  boxShadow: '0 2px 12px rgba(13,43,82,0.06)',
  animation: `slideUp 0.45s ease-out ${delay}s both`,
  transition: 'transform 0.22s, box-shadow 0.22s, border-color 0.22s',
  minWidth: 0,
})

const hoverIn = color => e => {
  e.currentTarget.style.transform = 'translateY(-3px)'
  e.currentTarget.style.boxShadow = `0 12px 28px ${color}26`
  e.currentTarget.style.borderColor = `${color}55`
}
const hoverOut = e => {
  e.currentTarget.style.transform = ''
  e.currentTarget.style.boxShadow = '0 2px 12px rgba(13,43,82,0.06)'
  e.currentTarget.style.borderColor = '#e6edf5'
}
const keyActivate = onClick => e => {
  if (onClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick() }
}

const CardTop = ({ icon: Icon, color, badge }) => (
  <>
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${color}, ${color}66)` }} />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
      <div style={{ background: `${color}14`, border: `1px solid ${color}26`, borderRadius: 12, width: 42, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon style={{ color, fontSize: 22 }} />
      </div>
      {badge && (
        <span style={{ background: `${color}12`, border: `1px solid ${color}2e`, borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 700, color, fontFamily: FONT, whiteSpace: 'nowrap' }}>{badge}</span>
      )}
    </div>
  </>
)

const CardFoot = ({ title, onClick, color }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 6 }}>
    <p style={{ fontSize: 13, fontWeight: 600, color: '#475569', fontFamily: FONT, lineHeight: 1.35, minWidth: 0 }}>{title}</p>
    {onClick && (
      <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 12, fontWeight: 700, color, fontFamily: FONT, flexShrink: 0 }}>
        দেখুন <MdArrowForward style={{ fontSize: 14 }} />
      </span>
    )}
  </div>
)

/* ── Stat card ── */
const StatCard = ({ title, value, subInfo, icon, color, badge, onClick, loading, delay }) => (
  <div
    className="db-anim"
    onClick={onClick}
    onKeyDown={keyActivate(onClick)}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    aria-label={onClick ? title : undefined}
    style={cardShell(color, delay, onClick)}
    onMouseEnter={onClick ? hoverIn(color) : undefined}
    onMouseLeave={onClick ? hoverOut : undefined}
  >
    <CardTop icon={icon} color={color} badge={badge} />
    <div style={{ fontSize: 'clamp(27px, 7vw, 34px)', fontWeight: 800, color: NAVY, lineHeight: 1.05, display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
      <Counter target={value} loading={loading} />
      {subInfo && <span style={{ fontSize: 12.5, fontWeight: 600, color: '#94a3b8', fontFamily: FONT }}>{subInfo}</span>}
    </div>
    <CardFoot title={title} onClick={onClick} color={color} />
  </div>
)

/* ── Money stat card (shows ৳ prefix) ── */
const MoneyCard = ({ title, value, icon, color, badge, onClick, loading, delay }) => (
  <div
    className="db-anim"
    onClick={onClick}
    onKeyDown={keyActivate(onClick)}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    aria-label={onClick ? title : undefined}
    style={cardShell(color, delay, onClick)}
    onMouseEnter={onClick ? hoverIn(color) : undefined}
    onMouseLeave={onClick ? hoverOut : undefined}
  >
    <CardTop icon={icon} color={color} badge={badge} />
    <div style={{ fontSize: 'clamp(18px, 5vw, 22px)', fontWeight: 800, color: NAVY, lineHeight: 1.15, minHeight: 36, display: 'flex', alignItems: 'center' }}>
      {loading
        ? <div className="skeleton" style={{ width: 90, height: 24 }} />
        : <span style={{ overflowWrap: 'anywhere' }}><span style={{ color }}>৳</span> {value.toLocaleString('bn-BD')}</span>}
    </div>
    <CardFoot title={title} onClick={onClick} color={color} />
  </div>
)

/* ── Section heading ── */
const SectionHead = ({ icon: Icon, title, sub }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 22, marginBottom: 12 }}>
    <div style={{ width: 34, height: 34, borderRadius: 10, background: `linear-gradient(135deg, ${NAVY}, #123a6e)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 12px rgba(13,43,82,0.25)' }}>
      <Icon style={{ color: '#6ee7b7', fontSize: 18 }} />
    </div>
    <div style={{ minWidth: 0 }}>
      <h3 style={{ fontSize: 15.5, fontWeight: 800, color: NAVY, fontFamily: FONT, lineHeight: 1.2 }}>{title}</h3>
      {sub && <p style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: FONT }}>{sub}</p>}
    </div>
    <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, #d9c07a88, #e6edf5)', marginLeft: 4 }} />
  </div>
)

/* ── Quick nav card ── */
const QuickCard = ({ icon: Icon, title, subtitle, count, color, onClick, loading, delay }) => (
  <div
    className="db-anim"
    onClick={onClick}
    onKeyDown={keyActivate(onClick)}
    role="button"
    tabIndex={0}
    aria-label={title}
    style={{
      background: '#fff', borderRadius: 16, padding: '14px 16px',
      border: '1px solid #e6edf5', cursor: 'pointer', minHeight: 72,
      boxShadow: '0 2px 10px rgba(13,43,82,0.05)',
      display: 'flex', alignItems: 'center', gap: 13,
      animation: `slideUp 0.45s ease-out ${delay}s both`,
      transition: 'transform 0.2s, box-shadow 0.2s, border-color 0.2s',
    }}
    onMouseEnter={hoverIn(color)}
    onMouseLeave={hoverOut}
  >
    <div style={{ width: 46, height: 46, borderRadius: 13, background: `${color}14`, border: `1px solid ${color}26`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon style={{ fontSize: 23, color }} />
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <p style={{ fontWeight: 700, fontSize: 14.5, color: NAVY, fontFamily: FONT }}>{title}</p>
      <p style={{ fontSize: 12, color: '#94a3b8', fontFamily: FONT, lineHeight: 1.35 }}>{subtitle}</p>
    </div>
    <div style={{ textAlign: 'right', flexShrink: 0 }}>
      <div style={{ fontSize: 25, fontWeight: 800, color, lineHeight: 1 }}>
        {loading ? '...' : count}
      </div>
      <MdArrowForward style={{ color: '#cbd5e1', fontSize: 15, marginTop: 3 }} />
    </div>
  </div>
)

/* ── Alert banner ── */
const AlertCard = ({ icon: Icon, color, bg, border, titleColor, subColor, title, sub, delay }) => (
  <div className="db-anim" style={{ background: bg, border: `1.5px solid ${border}`, borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, animation: `slideUp 0.45s ease-out ${delay}s both` }}>
    <div style={{ width: 40, height: 40, borderRadius: 12, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 6px 16px ${color}44` }}>
      <Icon style={{ color: '#fff', fontSize: 21 }} />
    </div>
    <div style={{ minWidth: 0 }}>
      <p style={{ fontWeight: 700, color: titleColor, fontSize: 13.5, fontFamily: FONT, lineHeight: 1.35 }}>{title}</p>
      <p style={{ color: subColor, fontSize: 12, fontFamily: FONT }}>{sub}</p>
    </div>
  </div>
)

const DashboardPage = () => {
  const navigate = useNavigate()
  const { stats, loading, fetchStats } = useDashboardStats()

  const hour = dhakaHour()
  const greeting = hour < 12 ? 'শুভ সকাল' : hour < 17 ? 'শুভ বিকেল' : 'শুভ সন্ধ্যা'
  const today = new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: DHAKA_TIME_ZONE })
  const currentYearLabel = bengaliDigits(stats.currentYear || currentYearDhaka())

  const statCards = [
    { title: 'মোট সদস্য সংখ্যা', value: stats.totalMembers, icon: MdPeople, color: NAVY, badge: 'সদস্য', onClick: () => navigate('/members'), delay: 0 },
    { title: 'মোট ভিও সংখ্যা', value: stats.totalVOs, icon: MdGroups, color: EMERALD, badge: 'গ্রুপ', onClick: () => navigate('/vo-list'), delay: 0.05 },
    { title: 'আজকের কিস্তি', value: stats.todayPayments, subInfo: `(নিশ্চিত: ${stats.todayConfirmed})`, icon: MdToday, color: '#d97706', badge: 'আজ', onClick: () => navigate('/today-kisti'), delay: 0.1 },
    { title: 'আগামীকালের কিস্তি', value: stats.tomorrowPayments, subInfo: `(নিশ্চিত: ${stats.tomorrowConfirmed})`, icon: MdEvent, color: '#0f766e', badge: 'আগামীকাল', onClick: () => navigate('/tomorrow-kisti'), delay: 0.15 },
    { title: 'আগামী ৭ দিনের কিস্তি', value: stats.nextWeekPayments, subInfo: `(নিশ্চিত: ${stats.nextWeekConfirmed})`, icon: MdEventAvailable, color: '#0369a1', badge: '৭ দিন পর', onClick: () => navigate('/next-week-kisti'), delay: 0.18 },
    { title: 'মোট বকেয়া সদস্য', value: stats.dueMembers, icon: MdWarning, color: '#dc2626', badge: 'বকেয়া', onClick: () => navigate('/due-report'), delay: 0.2 },
    { title: 'পেন্ডিং কালেকশন', value: stats.pendingCollections, icon: MdPendingActions, color: '#475569', badge: 'পোস্টিং বাকি', onClick: () => navigate('/collections'), delay: 0.25 },
  ]

  const latePayersCard = { title: 'নিয়মিত লেটকারী', value: stats.latePayers, icon: MdSchedule, color: '#b91c1c', badge: 'লেটকারী', onClick: () => navigate('/late-payers'), delay: 0.28 }
  const moneyCard = { title: 'টোটাল বাকি পাওনা', value: stats.totalDueAmount, icon: MdAttachMoney, color: '#be123c', badge: 'পাওনা', onClick: () => navigate('/total-due-amount'), delay: 0.3 }
  const actionCards = [
    { title: 'নতুন লোন আবেদন', value: stats.totalLoanApplications, icon: MdAddCard, color: '#0369a1', badge: 'লোন', onClick: () => navigate('/new-loan'), delay: 0.35 },
    { title: 'বই সংগ্রহ', value: stats.runningBooks, icon: MdBook, color: '#0e7490', badge: 'রানিং সদস্য', onClick: () => navigate('/book-collection'), delay: 0.4 },
    { title: 'জরুরী নোট', value: stats.totalNotes, icon: MdEditNote, color: '#d97706', badge: 'নোট', onClick: () => navigate('/notes'), delay: 0.45 },
    { title: 'বই লেখা হয়নি', value: stats.unwrittenKhata, icon: MdBook, color: '#c2410c', badge: 'বই বাকি', onClick: () => navigate('/unwritten-khata'), delay: 0.5 },
  ]

  return (
    <>
      <style>{`
        .db-stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        @media (min-width: 768px) { .db-stats-grid { grid-template-columns: repeat(3, 1fr); } }
        @media (min-width: 1100px) { .db-stats-grid { grid-template-columns: repeat(4, 1fr); } }
        .db-action-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        @media (min-width: 720px) { .db-action-grid { grid-template-columns: repeat(4, 1fr); } }
        .db-bottom-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 18px;
          margin-top: 4px;
        }
        @media (min-width: 720px) { .db-bottom-grid { grid-template-columns: 1fr 1fr; } }
        @media (min-width: 1100px) { .db-bottom-grid { grid-template-columns: repeat(3, 1fr); } }
        @media (prefers-reduced-motion: reduce) {
          .db-anim { animation: none !important; }
        }
      `}</style>

      <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto' }}>
        {/* ── Welcome Banner ── */}
        <div className="db-anim" style={{
          background: 'linear-gradient(135deg, #081426 0%, #0d2b52 55%, #0a3d3a 130%)',
          borderRadius: 20, padding: 'clamp(16px, 4vw, 24px)',
          marginBottom: 6,
          boxShadow: '0 14px 34px rgba(8,20,38,0.35)',
          position: 'relative', overflow: 'hidden',
          animation: 'slideUp 0.4s ease-out both',
        }}>
          <div style={{ position: 'absolute', top: -60, right: -40, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: -70, left: '30%', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(217,192,122,0.14), transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: 'linear-gradient(90deg, transparent, #d9c07a, transparent)' }} />

          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
              <BrandEmblem size={54} variant="topbar" />
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: 'clamp(19px, 5vw, 24px)', fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.2 }}>{greeting}!</h2>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2 }}>{today}</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  {[
                    { icon: <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 6px #4ade80', display: 'inline-block' }} />, label: 'সিস্টেম সক্রিয়' },
                    { icon: <RiShieldCheckLine style={{ color: '#86efac', fontSize: 13 }} />, label: 'নিরাপদ সংযোগ' },
                  ].map(({ icon, label }) => (
                    <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.1)', borderRadius: 30, padding: '4px 11px', border: '1px solid rgba(255,255,255,0.16)' }}>
                      {icon}
                      <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.9)', fontFamily: FONT }}>{label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[
                { label: 'মোট সদস্য', value: stats.totalMembers },
                { label: 'মোট ভিও', value: stats.totalVOs },
                { label: 'আজকের কিস্তি', value: stats.todayPayments },
              ].map(({ label, value }) => (
                <div key={label} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 14, padding: '10px 16px', textAlign: 'center', minWidth: 84 }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#fff', lineHeight: 1.1 }}>
                    {loading ? '...' : value}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Header row ── */}
        <SectionHead icon={MdDashboard} title="পরিসংখ্যান সারাংশ" sub="রিয়েল-টাইম তথ্য" />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -8, marginBottom: 12 }}>
          <button
            id="refresh-stats-btn"
            onClick={fetchStats}
            disabled={loading}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '9px 16px', fontSize: 13, fontWeight: 700, fontFamily: FONT,
              color: loading ? '#94a3b8' : NAVY, background: '#fff',
              border: '1px solid #dbe5f0', borderRadius: 12, minHeight: 42,
              cursor: loading ? 'default' : 'pointer',
              boxShadow: '0 2px 8px rgba(13,43,82,0.06)',
            }}
          >
            <MdRefresh className={loading ? 'spinner' : ''} style={{ fontSize: 17, color: EMERALD }} />
            রিফ্রেশ
          </button>
        </div>

        {/* ── Stat cards ── */}
        <div className="db-stats-grid">
          {statCards.map(c => <StatCard key={c.title} {...c} loading={loading} />)}
        </div>

        {/* ── Installment Analysis based on Disbursement Date ── */}
        <SectionHead icon={MdDateRange} title="ঋণ বিতরণ ও কিস্তি বিশ্লেষণ" sub="বিতরণের তারিখ অনুযায়ী" />
        <div className="db-action-grid">
          <StatCard
            title="১ম কিস্তি"
            value={stats.firstKistiCount || 0}
            subInfo="(বিতরণের পর মাস)"
            icon={MdCalendarToday}
            color={NAVY}
            badge="১ম কিস্তি"
            onClick={() => navigate('/first-kisti')}
            loading={loading}
            delay={0.3}
          />
          <StatCard
            title="২য় কিস্তি"
            value={stats.secondKistiCount || 0}
            subInfo="(বিতরণের ২য় মাস)"
            icon={MdEventAvailable}
            color="#0369a1"
            badge="২য় কিস্তি"
            onClick={() => navigate('/second-kisti')}
            loading={loading}
            delay={0.35}
          />
          <StatCard
            title={`${currentYearLabel} সালের কিস্তি`}
            value={stats.totalCurrentYearKistiCount || 0}
            subInfo={`(${stats.currentYearKistiList?.length || 0} জন)`}
            icon={MdSchedule}
            color="#d97706"
            badge={`${currentYearLabel} সাল`}
            onClick={() => navigate('/kisti-current-year')}
            loading={loading}
            delay={0.4}
          />
          <StatCard
            title="শেষ কিস্তি"
            value={stats.lastKistiCount || 0}
            subInfo="(১২তম মাস)"
            icon={MdCheckCircle}
            color={EMERALD}
            badge="শেষ কিস্তি"
            onClick={() => navigate('/last-kisti')}
            loading={loading}
            delay={0.45}
          />
        </div>

        {/* ── New Feature Cards ── */}
        <SectionHead icon={MdApps} title="লোন ও অন্যান্য" sub="বকেয়া, পাওনা ও আবেদন" />
        <div className="db-action-grid">
          <StatCard {...latePayersCard} loading={loading} />
          <MoneyCard {...moneyCard} loading={loading} />
          {actionCards.map(c => <StatCard key={c.title} {...c} loading={loading} />)}
        </div>

        {/* ── Disbursements (Loan & Savings) ── */}
        <SectionHead icon={MdAccountBalance} title="লোন ও সঞ্চয় প্রদান" sub="আজ ও আগামীকালের বিতরণ" />
        <div className="db-action-grid">
          <MoneyCard title={`আজকের লোন (${stats.todayLoanCount || 0} জন)`} value={stats.todayLoanAmount || 0} icon={MdAttachMoney} color='#0369a1' badge='আজ' loading={loading} delay={0.4} />
          <MoneyCard title={`আজকের সঞ্চয়ফেরত (${stats.todaySavingsCount || 0} জন)`} value={stats.todaySavingsAmount || 0} icon={MdSavings} color={EMERALD} badge='আজ' loading={loading} delay={0.45} />
          <MoneyCard title={`আগামীকালের লোন (${stats.tomorrowLoanCount || 0} জন)`} value={stats.tomorrowLoanAmount || 0} icon={MdAttachMoney} color={NAVY} badge='আগামীকাল' loading={loading} delay={0.5} />
          <MoneyCard title={`আগামীকালের সঞ্চয়ফেরত (${stats.tomorrowSavingsCount || 0} জন)`} value={stats.tomorrowSavingsAmount || 0} icon={MdSavings} color='#0f766e' badge='আগামীকাল' loading={loading} delay={0.55} />
        </div>

        {/* ── Bottom grid ── */}
        <div className="db-bottom-grid">
          {/* Quick nav */}
          <div>
            <SectionHead icon={MdApps} title="দ্রুত নেভিগেশন" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <QuickCard icon={MdPeople} title="সকল সদস্য" subtitle="সব ভিও-র সম্পূর্ণ সদস্য তালিকা" count={stats.totalMembers} color={NAVY} onClick={() => navigate('/members')} loading={loading} delay={0.3} />
              <QuickCard icon={MdGroups} title="ভিও তালিকা" subtitle="সকল ভিও গ্রুপ ও সদস্য" count={stats.totalVOs} color={EMERALD} onClick={() => navigate('/vo-list')} loading={loading} delay={0.36} />
            </div>
          </div>

          {/* Alerts + Status */}
          <div>
            <SectionHead icon={MdMonitorHeart} title="সতর্কতা ও অবস্থা" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Summary micro table */}
              <div className="db-anim" style={{ background: '#fff', border: '1px solid #e6edf5', borderRadius: 16, padding: '14px 16px 8px', boxShadow: '0 2px 10px rgba(13,43,82,0.05)', animation: 'slideUp 0.45s ease-out 0.32s both' }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', fontFamily: FONT, marginBottom: 6 }}>সিস্টেম স্ট্যাটাস</p>
                {[
                  { l: 'মোট সদস্য', v: stats.totalMembers, c: NAVY, I: MdPeople },
                  { l: 'সক্রিয় ভিও', v: stats.totalVOs, c: EMERALD, I: MdGroups },
                  { l: 'আজকের কিস্তি', v: stats.todayPayments, c: '#d97706', I: MdToday },
                  { l: 'আগামীকালের কিস্তি', v: stats.tomorrowPayments, c: '#0f766e', I: MdEvent },
                  { l: 'বকেয়া সদস্য', v: stats.dueMembers, c: '#dc2626', I: MdWarning },
                ].map(({ l, v, c, I }, i, arr) => (
                  <div key={l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: i < arr.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 26, height: 26, borderRadius: 8, background: `${c}12`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <I style={{ fontSize: 15, color: c }} />
                      </span>
                      <span style={{ fontSize: 13, color: '#475569', fontFamily: FONT }}>{l}</span>
                    </div>
                    <span style={{ fontSize: 15, fontWeight: 800, color: c }}>{loading ? '...' : v}</span>
                  </div>
                ))}
              </div>

              {/* Alerts */}
              {!loading && stats.todayPayments > 0 && (
                <AlertCard icon={MdToday} color="#d97706" bg="linear-gradient(135deg,#fffbeb,#fef3c7)" border="#fde68a" titleColor="#92400e" subColor="#b45309" title={`আজ ${stats.todayPayments} জন সদস্যের কিস্তির তারিখ`} sub="সদস্যদের সাথে যোগাযোগ করুন" delay={0.42} />
              )}
              {!loading && stats.dueMembers > 0 && (
                <AlertCard icon={MdWarning} color="#dc2626" bg="linear-gradient(135deg,#fff5f5,#fee2e2)" border="#fecaca" titleColor="#7f1d1d" subColor="#b91c1c" title={`${stats.dueMembers} জন সদস্যের বকেয়া রয়েছে`} sub="দ্রুত ব্যবস্থা নিন" delay={0.5} />
              )}
              {!loading && stats.dueMembers === 0 && stats.todayPayments === 0 && (
                <AlertCard icon={MdCheckCircle} color={EMERALD} bg="linear-gradient(135deg,#f0fdf4,#dcfce7)" border="#bbf7d0" titleColor="#14532d" subColor="#15803d" title="সব কিছু ঠিকঠাক আছে" sub="কোনো বকেয়া বা কিস্তি নেই" delay={0.42} />
              )}
              {loading && (
                <div style={{ background: '#fff', border: '1px solid #e6edf5', borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <MdAccessTime style={{ color: '#94a3b8', fontSize: 20 }} />
                  <span style={{ color: '#94a3b8', fontSize: 13, fontFamily: FONT }}>তথ্য লোড হচ্ছে...</span>
                </div>
              )}
            </div>
          </div>

          {/* Cash Calculator */}
          <div>
            <SectionHead icon={MdAttachMoney} title="টাকা ক্যালকুলেটর" />
            <CashCalculator />
          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 26, paddingTop: 16, borderTop: '1px solid #e2e8f0', fontSize: 12, color: '#94a3b8', fontFamily: FONT, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, flexWrap: 'wrap' }}>
          <RiShieldCheckLine style={{ color: EMERALD, fontSize: 14 }} />
          SM Brac Panel সদস্য ব্যবস্থাপনা সিস্টেম — সকল তথ্য সুরক্ষিত
        </div>
      </div>
    </>
  )
}

export default DashboardPage
