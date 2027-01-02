import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MdArrowBack, MdWarning, MdGroups, MdPeople,
  MdPhone, MdAttachMoney, MdCalendarToday,
  MdExpandMore, MdExpandLess, MdRefresh, MdChevronRight,
  MdToday, MdEvent, MdEventAvailable, MdCheckCircle, MdVerified,
  MdSearch, MdSchedule,
} from 'react-icons/md'
import BrandEmblem from '../BrandEmblem'
import { formatDate, formatMoney, getDaysOverdue } from '../../lib/memberFormat'
import { bengaliDigits, currentYearDhaka, dhakaDatePlusDays } from '../../lib/date'
import {
  selectDateKistiMembers,
  selectInstallmentKistiMembers,
  selectCurrentYearKistiMembers,
} from '../../lib/kisti'
import { useKistiMembers } from '../../hooks/useKistiMembers'

// ─────────────────────────────────────────────────────────────
// ৭টি কিস্তি রিপোর্টের অভিন্ন page (আগে প্রতিটি আলাদা ~৪০০ লাইনের ফাইল ছিল)।
// variant অনুযায়ী শুধু config বদলায়: শিরোনাম, তারিখের window, রঙ, লেবেল।
// হিসাব src/lib/kisti.js-এ, data hook src/hooks/useKistiMembers.js-এ।
// ডিজাইন: নেভি + এমেরাল্ড + গোল্ড প্রফেশনাল থিম; সব spacing inline
// (global * {margin:0;padding:0} Tailwind spacing utility মেরে ফেলে)।
// ─────────────────────────────────────────────────────────────

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const NAVY_DEEP = '#0a1628'
const EMERALD = '#059669'
const GOLD = '#d9c07a'
const SLATE = '#64748b'
const BORDER = '#e6edf5'

const getConfig = (variant) => {
  const yearLabel = bengaliDigits(currentYearDhaka())
  const configs = {
    today: {
      family: 'date', offsetDays: 0, icon: MdToday,
      transform: (data) => selectDateKistiMembers(data, 0),
      errorLabel: 'Kisti members fetch error:',
      title: 'আজকের কিস্তি সংগ্রহ',
      subtitle: 'আজকের নির্ধারিত, সম্ভাব্য এবং সকল বকেয়া কিস্তির তালিকা',
      expectedBadge: 'আজ সম্ভাব্য তারিখ', regularBadge: 'আজ নির্ধারিত কিস্টি',
      dayLabel: 'আজ',
      accent: '#b45309', accentBg: '#fffbeb', accentBorder: '#fde68a',
      summaryFirst: { label: 'মোট সংগ্রহ করতে হবে', accent: '#d97706' },
      emptyTitle: 'আজ কোনো সদস্যের কিস্তি নেই!',
      emptyText: 'আজকের দিনটি আপনার জন্য ফাঁকা।',
      sectionLabel: 'ভিও-ভিত্তিক কিস্তির তালিকা',
    },
    tomorrow: {
      family: 'date', offsetDays: 1, icon: MdEvent,
      transform: (data) => selectDateKistiMembers(data, 1),
      errorLabel: 'Kisti members fetch error:',
      title: 'আগামীকালের কিস্তি সংগ্রহ',
      subtitle: 'আগামীকালের নির্ধারিত, সম্ভাব্য এবং সকল বকেয়া কিস্তির তালিকা',
      expectedBadge: 'আগামীকাল সম্ভাব্য', regularBadge: 'আগামীকাল নির্ধারিত',
      dayLabel: 'কাল',
      accent: EMERALD, accentBg: '#ecfdf5', accentBorder: '#a7f3d0',
      summaryFirst: { label: 'মোট সংগ্রহ করতে হবে', accent: '#10b981' },
      emptyTitle: 'আগামীকাল কোনো সদস্যের কিস্তি নেই!',
      emptyText: 'আগামীকালকের দিনটি আপনার জন্য ফাঁকা।',
      sectionLabel: 'ভিও-ভিত্তিক কিস্তির তালিকা',
    },
    nextWeek: {
      family: 'date', offsetDays: 7, icon: MdEventAvailable,
      transform: (data) => selectDateKistiMembers(data, 7),
      errorLabel: 'Kisti members fetch error:',
      title: 'আগামী ৭ দিনের কিস্তি',
      subtitle: 'আগামী ১ সপ্তাহ পর যাদের কিস্তির তারিখ তাদের তালিকা (অ্যাডভান্স মনে করিয়ে দেয়ার জন্য)',
      expectedBadge: 'সম্ভাব্য তারিখ', regularBadge: 'নির্ধারিত কিস্টি',
      dayLabel: '৭ দিন পর',
      accent: NAVY, accentBg: '#eef3f9', accentBorder: '#cbd8ea',
      summaryFirst: { label: 'মোট কিস্তি (৭ দিন পর)', accent: '#34d399' },
      emptyTitle: '৭ দিন পর কোনো কিস্তি নেই!',
      emptyText: 'আগামী সপ্তাহে কোনো সদস্যের কিস্তি সংগ্রহের তারিখ নেই।',
      sectionLabel: 'ভিও-ভিত্তিক কিস্তির তালিকা (আগামী ৭ দিন)',
    },
    first: {
      family: 'installment',
      transform: (data) => selectInstallmentKistiMembers(data, 1, 'kistiDate'),
      errorLabel: 'First kisti fetch error:',
      title: '১ম কিস্তি রিপোর্ট',
      subtitle: 'ঋণ বিতরণের ১ মাসের ১ম কিস্তির ভিও-ভিত্তিক রিপোর্ট',
      badgeText: (m) => `১ম কিস্তি: ${formatDate(m.kistiDate)}`,
      accent: NAVY, accentBg: '#eef3f9', accentBorder: '#cbd8ea',
      summaryCards: ({ filteredMembers, byVO }) => [
        { icon: MdPeople, label: '১ম কিস্তির সদস্য', value: filteredMembers.length, accent: '#93c5fd' },
        { icon: MdGroups, label: 'ভিও সংখ্যা', value: byVO.length, accent: '#34d399' },
        { icon: MdCalendarToday, label: 'ধাপ', value: '১ম মাস', accent: GOLD },
      ],
      emptyText: '১ম কিস্তির কোনো সদস্য পাওয়া যায়নি',
    },
    second: {
      family: 'installment',
      transform: (data) => selectInstallmentKistiMembers(data, 2, 'kistiDate'),
      errorLabel: 'Second kisti fetch error:',
      title: '২য় কিস্তি রিপোর্ট',
      subtitle: 'ঋণ বিতরণের ২য় মাসের কিস্তির ভিও-ভিত্তিক রিপোর্ট',
      badgeText: (m) => `২য় কিস্তি: ${formatDate(m.kistiDate)}`,
      accent: EMERALD, accentBg: '#ecfdf5', accentBorder: '#a7f3d0',
      summaryCards: ({ filteredMembers, byVO }) => [
        { icon: MdPeople, label: '২য় কিস্তির সদস্য', value: filteredMembers.length, accent: '#34d399' },
        { icon: MdGroups, label: 'ভিও সংখ্যা', value: byVO.length, accent: '#93c5fd' },
        { icon: MdEventAvailable, label: 'ধাপ', value: '২য় মাস', accent: GOLD },
      ],
      emptyText: '২য় কিস্তির কোনো সদস্য পাওয়া যায়নি',
    },
    last: {
      family: 'installment', layout: 'last',
      transform: (data) => selectInstallmentKistiMembers(data, 12, 'kistiDate'),
      errorLabel: 'Last kisti fetch error:',
      title: 'শেষ কিস্তি তালিকা',
      subtitle: 'ঋণ দেওয়ার ১২তম মাসে যাদের শেষ কিস্তি পড়েছে (এই মাসের তালিকায়)',
      badgeText: (m) => `শেষ (১২তম) কিস্তি: ${formatDate(m.kistiDate)}`,
      accent: '#92400e', accentBg: '#fffbeb', accentBorder: '#fde68a',
    },
    currentYear: {
      family: 'installment',
      transform: selectCurrentYearKistiMembers,
      errorLabel: 'Current-year kisti fetch error:',
      title: `${yearLabel} সালের কিস্তি রিপোর্ট`,
      subtitle: `${yearLabel} সালে বিতরণ করা ঋণের কিস্তি সংখ্যার ভিও-ভিত্তিক রিপোর্ট`,
      badgeText: (m) => `${yearLabel} এ ${m.countCurrentYear} টি কিস্তি`,
      accent: '#b45309', accentBg: '#fffbeb', accentBorder: '#fde68a',
      showInstallmentTotals: true,
      summaryCards: ({ filteredMembers, byVO, totalInstallments }) => [
        { icon: MdSchedule, label: `${yearLabel} এ মোট কিস্তি`, value: totalInstallments, accent: GOLD },
        { icon: MdPeople, label: 'সদস্য সংখ্যা', value: filteredMembers.length, accent: '#34d399' },
        { icon: MdGroups, label: 'ভিও সংখ্যা', value: byVO.length, accent: '#93c5fd' },
      ],
      emptyText: `${yearLabel} সালে কোনো কিস্তি পাওয়া যায়নি`,
    },
  }
  return configs[variant]
}

// ── Overdue severity (তারিখ-ভিত্তিক রিপোর্ট; অর্থ আগের মতোই) ──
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

const AvatarTile = ({ name, accent, accentBg, accentBorder }) => (
  <div style={{
    width: 40, height: 40, borderRadius: 12, flexShrink: 0,
    background: accentBg, border: `1px solid ${accentBorder}`,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 16, fontWeight: 800, color: accent, fontFamily: FONT,
  }}>
    {(name || '').trim().charAt(0) || 'স'}
  </div>
)

const metaStyle = {
  fontSize: 12, color: SLATE, display: 'inline-flex',
  alignItems: 'center', gap: 3, fontFamily: FONT,
}

// ── তারিখ-ভিত্তিক সদস্য row ──────────────────────────────
const DateKistiMemberRow = ({ member, config }) => {
  const targetDate = dhakaDatePlusDays(config.offsetDays)
  const isExpected = member.expected_payment_date === targetDate
  const isRegular = member.loan_payment_date === targetDate
  const days = getDaysOverdue(member.loan_payment_date)
  const sev = getOverdueSeverity(days)
  const DayIcon = config.icon

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 11,
      padding: '12px 16px', borderBottom: '1px solid #f1f5f9',
      background: isExpected ? '#f6fef9' : (days >= 30 ? '#fffafa' : '#fff'),
    }}>
      <AvatarTile name={member.full_name} accent={NAVY} accentBg="#eef3f9" accentBorder="#dbe5f0" />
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
          {isExpected && (
            <span style={chipStyle('#ecfdf5', '#047857', '#a7f3d0')}>{config.expectedBadge}</span>
          )}
          {isRegular && (
            <span style={chipStyle(config.accentBg, config.accent, config.accentBorder)}>
              {config.regularBadge}
            </span>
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
      {days && sev && !isRegular && !isExpected && (
        <div style={{
          background: sev.bg, border: `1px solid ${sev.border}`, color: sev.text,
          borderRadius: 12, padding: '6px 10px', textAlign: 'center',
          flexShrink: 0, minWidth: 58,
        }}>
          <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>{days}</div>
          <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: FONT, opacity: 0.85 }}>দিন পূর্বে</div>
        </div>
      )}
      {isExpected && (
        <div style={{
          background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857',
          borderRadius: 12, padding: '6px 10px', textAlign: 'center',
          flexShrink: 0, minWidth: 58,
        }}>
          <MdCheckCircle style={{ fontSize: 20 }} />
          <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: FONT }}>{config.dayLabel}</div>
        </div>
      )}
      {isRegular && (
        <div style={{
          background: config.accentBg, border: `1px solid ${config.accentBorder}`, color: config.accent,
          borderRadius: 12, padding: '6px 10px', textAlign: 'center',
          flexShrink: 0, minWidth: 58,
        }}>
          <DayIcon style={{ fontSize: 20 }} />
          <div style={{ fontSize: 9.5, fontWeight: 700, fontFamily: FONT }}>{config.dayLabel}</div>
        </div>
      )}
    </div>
  )
}

// ── ক্রম-ভিত্তিক সদস্য row ───────────────────────────────
const InstallmentKistiMemberRow = ({ member, config }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 11,
    padding: '12px 16px', borderBottom: '1px solid #f1f5f9', background: '#fff',
  }}>
    <AvatarTile name={member.full_name} accent={config.accent} accentBg={config.accentBg} accentBorder={config.accentBorder} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 700, fontSize: 14, color: NAVY, fontFamily: FONT, lineHeight: 1.35 }}>
          {member.full_name}
        </span>
        {member.member_number && (
          <span style={{
            background: NAVY, color: '#dbeafe', padding: '2px 7px',
            borderRadius: 6, fontSize: 10, fontWeight: 700, fontFamily: FONT,
          }}>
            #{member.member_number}
          </span>
        )}
        {member.father_name && (
          <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: FONT }}>({member.father_name})</span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 3, flexWrap: 'wrap' }}>
        {member.phone_number && (
          <a
            href={`tel:${member.phone_number}`}
            style={{ ...metaStyle, textDecoration: 'none', color: EMERALD, fontWeight: 600 }}
          >
            <MdPhone style={{ fontSize: 12 }} />{member.phone_number}
          </a>
        )}
        {member.loan_disbursement_date && (
          <span style={metaStyle}>
            <MdCalendarToday style={{ fontSize: 12, color: EMERALD }} />
            বিতরণ: {formatDate(member.loan_disbursement_date)}
          </span>
        )}
      </div>
    </div>
    <div style={{ textAlign: 'right', flexShrink: 0 }}>
      <span style={{
        display: 'inline-block', padding: '4px 10px', borderRadius: 10,
        background: config.accentBg, border: `1px solid ${config.accentBorder}`,
        color: config.accent, fontSize: 11.5, fontWeight: 800, fontFamily: FONT,
      }}>
        {config.badgeText(member)}
      </span>
      {member.loan_amount && (
        <div style={{ marginTop: 4, fontSize: 13.5, fontWeight: 800, color: NAVY, fontFamily: FONT }}>
          {formatMoney(member.loan_amount)}
        </div>
      )}
    </div>
  </div>
)

// ── VO accordion card (দুই পরিবারের জন্যই) ──────────────
const VOKistiCard = ({ vo, members, idx, navigateToVO, config }) => {
  const [expanded, setExpanded] = useState(false)
  const isDate = config.family === 'date'

  const sorted = useMemo(() =>
    isDate
      ? [...members].sort((a, b) =>
          (getDaysOverdue(b.loan_payment_date) || 0) - (getDaysOverdue(a.loan_payment_date) || 0))
      : members,
    [isDate, members]
  )

  const maxDays = isDate && sorted.length > 0 ? (getDaysOverdue(sorted[0].loan_payment_date) || 0) : 0
  const sev = getOverdueSeverity(maxDays)
  const totalInstallments = useMemo(() =>
    members.reduce((sum, m) => sum + (m.countCurrentYear || 0), 0),
    [members]
  )
  const voNumber = isDate ? vo.vo_number : (vo?.vo_number || members[0]?.vo_number)
  const DayIcon = config.icon

  return (
    <div style={{
      background: '#fff', borderRadius: 18, overflow: 'hidden',
      border: `1px solid ${BORDER}`,
      boxShadow: '0 2px 12px rgba(13,31,60,0.06)',
      animation: `slideUp 0.35s ease-out ${idx * (isDate ? 0.06 : 0.05)}s both`,
    }}>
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
          background: `linear-gradient(180deg, ${config.accent}, ${GOLD})`,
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
            ভিও নং- {String(voNumber).padStart(2, '0')}
          </p>
          {vo?.vo_name && (
            <p style={{ fontSize: 12, color: SLATE, fontFamily: FONT, marginTop: 1 }}>{vo.vo_name}</p>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
          <div style={{
            background: config.accentBg, border: `1px solid ${config.accentBorder}`,
            borderRadius: 20, padding: '3px 10px',
            display: 'flex', alignItems: 'center', gap: 5,
          }}>
            {isDate && <DayIcon style={{ color: config.accent, fontSize: 13 }} />}
            <span style={{ fontSize: 12.5, fontWeight: 800, color: config.accent, fontFamily: FONT }}>
              {members.length} জন{!isDate && config.showInstallmentTotals ? ` (${totalInstallments} কিস্তি)` : ''}
            </span>
          </div>
          {isDate && maxDays > 0 && sev && (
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

      <div style={{ display: 'flex', borderTop: '1px solid #f1f5f9' }}>
        <button
          onClick={() => navigateToVO(voNumber)}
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

      {expanded && (
        <div style={{ borderTop: '1px solid #f1f5f9' }}>
          {sorted.map(m => isDate
            ? <DateKistiMemberRow key={m.id} member={m} config={config} />
            : <InstallmentKistiMemberRow key={m.id} member={m} config={config} />)}
        </div>
      )}
    </div>
  )
}

// ── Banner summary chips ────────────────────────────────
const SummaryChips = ({ cards, loading }) => (
  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
    {cards.map(({ icon: CardIcon, label, value, accent }) => (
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
          {CardIcon && <CardIcon style={{ fontSize: 17, color: accent }} />}
          {loading ? '…' : value}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', fontFamily: FONT, marginTop: 2, lineHeight: 1.4 }}>
          {label}
        </div>
      </div>
    ))}
  </div>
)

// ── Search input (emerald focus) ────────────────────────
const SearchBox = ({ value, onChange, placeholder }) => (
  <div style={{ position: 'relative', marginBottom: 18 }}>
    <MdSearch style={{
      position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)',
      color: '#94a3b8', fontSize: 20, pointerEvents: 'none',
    }} />
    <input
      type="text"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      style={{
        width: '100%', height: 50, boxSizing: 'border-box',
        padding: '0 14px 0 44px', borderRadius: 14,
        border: '1.5px solid #dbe5f0', background: '#fff',
        fontSize: 13.5, fontFamily: FONT, color: NAVY, outline: 'none',
        boxShadow: '0 2px 8px rgba(13,31,60,0.04)',
        transition: 'border-color 0.15s, box-shadow 0.15s',
      }}
      onFocus={e => {
        e.currentTarget.style.borderColor = EMERALD
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.16)'
      }}
      onBlur={e => {
        e.currentTarget.style.borderColor = '#dbe5f0'
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(13,31,60,0.04)'
      }}
    />
  </div>
)

// ── Main page ───────────────────────────────────────────
const KistiReportPage = ({ variant }) => {
  const navigate = useNavigate()
  const config = useMemo(() => getConfig(variant), [variant])
  const isDate = config.family === 'date'
  const isLast = config.layout === 'last'
  const {
    members, filteredMembers, byVO, loading, search, setSearch, fetchMembers,
  } = useKistiMembers(config)

  const totalInstallments = useMemo(() =>
    filteredMembers.reduce((sum, m) => sum + (m.countCurrentYear || 0), 0),
    [filteredMembers]
  )

  const DayIcon = config.icon

  const summaryCards = isLast
    ? [
        { icon: MdPeople, label: 'এই মাসে শেষ (১২তম) কিস্তির মোট সদস্য', value: `${filteredMembers.length} জন`, accent: GOLD },
        { icon: MdGroups, label: 'মোট ভিও গ্রুপ', value: byVO.length, accent: '#34d399' },
      ]
    : isDate
      ? [
          { icon: MdPeople, ...config.summaryFirst, value: members.length },
          {
            icon: MdWarning, label: 'মোট বকেয়া সদস্য',
            value: members.filter(m => getDaysOverdue(m.loan_payment_date) > 0).length,
            accent: '#fca5a5',
          },
          { icon: MdGroups, label: 'মোট ভিও', value: byVO.length, accent: '#34d399' },
        ]
      : config.summaryCards({ filteredMembers, byVO, totalInstallments })

  return (
    <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto', paddingBottom: isLast ? 48 : 0 }}>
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
              <h1 style={{
                fontSize: 'clamp(18px, 5vw, 22px)', fontWeight: 800, color: '#fff',
                fontFamily: FONT, lineHeight: 1.3,
                display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
              }}>
                {config.title}
                {isLast && (
                  <span style={{
                    background: 'rgba(217,192,122,0.18)', border: `1px solid ${GOLD}66`,
                    color: '#f5d08a', fontSize: 11, fontWeight: 700,
                    padding: '2px 9px', borderRadius: 20, fontFamily: FONT,
                  }}>
                    ১২তম মাস
                  </span>
                )}
              </h1>
              <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>
                {config.subtitle}
              </p>
            </div>
            <button
              id={isDate ? 'refresh-kisti-btn' : undefined}
              onClick={fetchMembers}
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

          <SummaryChips cards={summaryCards} loading={loading} />
        </div>
      </div>

      {/* Search (ক্রম-ভিত্তিক রিপোর্টে) */}
      {!isDate && (
        <SearchBox
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={isLast
            ? 'নাম, সদস্য নং, মোবাইল বা ভিও নং দিয়ে খুঁজুন...'
            : 'সদস্যের নাম, নম্বর বা ভিও দিয়ে খুঁজুন...'}
        />
      )}

      {/* Content */}
      {loading ? (
        isLast ? (
          <div style={{
            background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 18,
            padding: '48px 16px', textAlign: 'center',
            boxShadow: '0 2px 12px rgba(13,31,60,0.05)',
          }}>
            <div className="spinner" style={{
              width: 36, height: 36, margin: '0 auto 16px', borderRadius: '50%',
              border: '3px solid #d1fae5', borderTopColor: EMERALD,
            }} />
            <p style={{ color: SLATE, fontSize: 13.5, fontFamily: FONT }}>শেষ কিস্তির তথ্য লোড হচ্ছে...</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: isDate ? 14 : 12 }}>
            {[...Array(3)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: isDate ? 100 : 80, borderRadius: 18 }} />
            ))}
          </div>
        )
      ) : isDate ? (
        <>
          {members.length === 0 && (
            <div style={{
              background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 20,
              padding: '56px 20px', textAlign: 'center',
              boxShadow: '0 2px 12px rgba(13,31,60,0.05)',
              animation: 'slideUp 0.4s ease-out both',
            }}>
              <div style={{
                width: 76, height: 76, borderRadius: '50%', margin: '0 auto 16px',
                background: config.accentBg, border: `2px solid ${config.accentBorder}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <DayIcon style={{ fontSize: 36, color: config.accent }} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, fontFamily: FONT, marginBottom: 6 }}>
                {config.emptyTitle}
              </h3>
              <p style={{ fontSize: 13.5, color: SLATE, fontFamily: FONT }}>{config.emptyText}</p>
            </div>
          )}
          {byVO.length > 0 && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                  background: `linear-gradient(135deg, ${NAVY}, #123a6e)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <MdGroups style={{ color: '#6ee7b7', fontSize: 17 }} />
                </div>
                <p style={{ fontSize: 14, fontWeight: 800, color: NAVY, fontFamily: FONT }}>
                  {config.sectionLabel}
                </p>
                <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${GOLD}88, ${BORDER})` }} />
              </div>
              <div style={{ display: 'grid', gap: 14 }}>
                {byVO.map(({ voNum, members: mems, vo }, idx) => (
                  <VOKistiCard
                    key={voNum}
                    vo={vo || { vo_number: voNum, vo_name: null }}
                    members={mems}
                    idx={idx}
                    config={config}
                    navigateToVO={(n) => navigate(`/vo/${n}`)}
                  />
                ))}
              </div>
            </>
          )}
        </>
      ) : byVO.length === 0 ? (
        <div style={{
          background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 20,
          padding: '52px 24px', textAlign: 'center',
          boxShadow: '0 2px 12px rgba(13,31,60,0.05)',
          animation: 'slideUp 0.4s ease-out both',
        }}>
          <div style={{
            width: 70, height: 70, borderRadius: '50%', margin: '0 auto 15px',
            background: config.accentBg, border: `2px solid ${config.accentBorder}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <MdCheckCircle style={{ fontSize: 34, color: config.accent }} />
          </div>
          {isLast ? (
            <>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: NAVY, fontFamily: FONT }}>
                {search ? 'কোনো সদস্য খুঁজে পাওয়া যায়নি' : 'এই মাসে কোনো শেষ কিস্তি নেই'}
              </h3>
              <p style={{ fontSize: 12.5, color: '#94a3b8', fontFamily: FONT, marginTop: 5, lineHeight: 1.55 }}>
                {search ? 'অন্য সার্চ টার্ম চেষ্টা করুন' : 'চলতি মাসে ঋণ নেওয়ার ১২তম মাস শেষ হওয়া কোনো বকেয়া কিস্তি নেই'}
              </p>
            </>
          ) : (
            <p style={{ fontSize: 15, fontWeight: 700, color: SLATE, fontFamily: FONT }}>{config.emptyText}</p>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: isLast ? 12 : 14 }}>
          {byVO.map(({ voNum, members: mems, vo }, idx) => (
            <VOKistiCard
              key={voNum}
              vo={vo}
              members={mems}
              idx={idx}
              config={config}
              navigateToVO={(num) => navigate(`/vo/${num}`)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default KistiReportPage
