import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MdArrowBack, MdWarning, MdGroups, MdPeople,
  MdPhone, MdAttachMoney, MdCalendarToday,
  MdExpandMore, MdExpandLess, MdRefresh, MdChevronRight,
  MdToday, MdEvent, MdEventAvailable, MdCheckCircle, MdVerified,
  MdSearch, MdSchedule,
} from 'react-icons/md'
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
// ─────────────────────────────────────────────────────────────

const DATE_GRADIENTS = [
  ['#d97706', '#b45309'],
  ['#f59e0b', '#d97706'],
  ['#059669', '#047857'],
  ['#0891b2', '#0e7490'],
  ['#4f46e5', '#7c3aed'],
  ['#e11d48', '#be123c'],
]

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
      regularChipBg: '#fef3c7', regularChipColor: '#92400e',
      dayLabel: 'আজ', regularBadgeBg: '#f59e0b',
      summaryFirst: { label: 'মোট সংগ্রহ করতে হবে', g1: '#d97706', g2: '#b45309' },
      emptyTitle: 'আজ কোনো সদস্যের কিস্তি নেই! 🎉',
      emptyText: 'আজকের দিনটি আপনার জন্য ফাঁকা।',
      emptyGradient: 'linear-gradient(135deg,#fef3c7,#fde68a)', emptyBorder: '#fcd34d',
      emptyIconColor: '#d97706', emptyTitleColor: '#92400e',
      sectionLabel: 'ভিও-ভিত্তিক কিস্তির তালিকা', sectionColor: '#d97706',
      gradients: DATE_GRADIENTS,
    },
    tomorrow: {
      family: 'date', offsetDays: 1, icon: MdEvent,
      transform: (data) => selectDateKistiMembers(data, 1),
      errorLabel: 'Kisti members fetch error:',
      title: 'আগামীকালের কিস্তি সংগ্রহ',
      subtitle: 'আগামীকালের নির্ধারিত, সম্ভাব্য এবং সকল বকেয়া কিস্তির তালিকা',
      expectedBadge: 'আগামীকাল সম্ভাব্য', regularBadge: 'আগামীকাল নির্ধারিত',
      regularChipBg: '#fef3c7', regularChipColor: '#92400e',
      dayLabel: 'কাল', regularBadgeBg: '#84cc16',
      summaryFirst: { label: 'মোট সংগ্রহ করতে হবে', g1: '#84cc16', g2: '#4d7c0f' },
      emptyTitle: 'আগামীকাল কোনো সদস্যের কিস্তি নেই! 🎉',
      emptyText: 'আগামীকালকের দিনটি আপনার জন্য ফাঁকা।',
      emptyGradient: 'linear-gradient(135deg,#ecfccb,#d9f99d)', emptyBorder: '#bef264',
      emptyIconColor: '#65a30d', emptyTitleColor: '#3f6212',
      sectionLabel: 'ভিও-ভিত্তিক কিস্তির তালিকা', sectionColor: '#65a30d',
      gradients: DATE_GRADIENTS,
    },
    nextWeek: {
      family: 'date', offsetDays: 7, icon: MdEventAvailable,
      transform: (data) => selectDateKistiMembers(data, 7),
      errorLabel: 'Kisti members fetch error:',
      title: 'আগামী ৭ দিনের কিস্তি',
      subtitle: 'আগামী ১ সপ্তাহ পর যাদের কিস্তির তারিখ তাদের তালিকা (অ্যাডভান্স মনে করিয়ে দেয়ার জন্য)',
      expectedBadge: 'সম্ভাব্য তারিখ', regularBadge: 'নির্ধারিত কিস্টি',
      regularChipBg: '#ccfbf1', regularChipColor: '#115e59',
      dayLabel: '৭ দিন পর', regularBadgeBg: '#14b8a6',
      summaryFirst: { label: 'মোট কিস্তি (৭ দিন পর)', g1: '#0f766e', g2: '#115e59' },
      emptyTitle: '৭ দিন পর কোনো কিস্তি নেই! 🎉',
      emptyText: 'আগামী সপ্তাহে কোনো সদস্যের কিস্তি সংগ্রহের তারিখ নেই।',
      emptyGradient: 'linear-gradient(135deg,#ccfbf1,#99f6e4)', emptyBorder: '#5eead4',
      emptyIconColor: '#0f766e', emptyTitleColor: '#134e4a',
      sectionLabel: 'ভিও-ভিত্তিক কিস্তির তালিকা (আগামী ৭ দিন)', sectionColor: '#0f766e',
      gradients: DATE_GRADIENTS,
    },
    first: {
      family: 'installment',
      transform: (data) => selectInstallmentKistiMembers(data, 1, 'kistiDate'),
      errorLabel: 'First kisti fetch error:',
      title: '১ম কিস্তি রিপোর্ট',
      subtitle: 'ঋণ বিতরণের ১ মাসের ১ম কিস্তির ভিও-ভিত্তিক রিপোর্ট',
      badgeText: (m) => `১ম কিস্তি: ${formatDate(m.kistiDate)}`,
      badgeBg: '#e0e7ff', badgeColor: '#4338ca', badgeWeight: 700,
      phoneColor: '#4f46e5',
      actionColor: '#4338ca', actionHoverBg: '#eef2ff',
      gradients: [
        ['#4f46e5', '#7c3aed'], ['#0891b2', '#0e7490'], ['#059669', '#047857'],
        ['#d97706', '#b45309'], ['#7c3aed', '#6d28d9'],
      ],
      summaryCards: ({ filteredMembers, byVO }) => [
        { icon: MdPeople, label: '১ম কিস্তির সদস্য', value: filteredMembers.length, g1: '#4f46e5', g2: '#3730a3' },
        { icon: MdGroups, label: 'ভিও সংখ্যা', value: byVO.length, g1: '#059669', g2: '#047857' },
        { icon: MdCalendarToday, label: 'ধাপ', value: '১ম মাস', g1: '#0891b2', g2: '#0e7490' },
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
      badgeBg: '#e0f2fe', badgeColor: '#0369a1', badgeWeight: 700,
      phoneColor: '#4f46e5',
      actionColor: '#0369a1', actionHoverBg: '#e0f2fe',
      gradients: [
        ['#0ea5e9', '#0284c7'], ['#059669', '#047857'], ['#4f46e5', '#7c3aed'],
        ['#0891b2', '#0e7490'], ['#d97706', '#b45309'],
      ],
      summaryCards: ({ filteredMembers, byVO }) => [
        { icon: MdPeople, label: '২য় কিস্তির সদস্য', value: filteredMembers.length, g1: '#0ea5e9', g2: '#0284c7' },
        { icon: MdGroups, label: 'ভিও সংখ্যা', value: byVO.length, g1: '#059669', g2: '#047857' },
        { icon: MdEventAvailable, label: 'ধাপ', value: '২য় মাস', g1: '#84cc16', g2: '#65a30d' },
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
      badgeBg: '#fce7f3', badgeColor: '#be185d', badgeWeight: 700,
      phoneColor: '#ec4899',
      actionColor: '#be185d', actionHoverBg: '#fdf2f8',
      gradients: [
        ['#ec4899', '#be185d'], ['#d97706', '#b45309'], ['#059669', '#047857'],
        ['#4f46e5', '#3730a3'], ['#8b5cf6', '#6d28d9'],
      ],
    },
    currentYear: {
      family: 'installment',
      transform: selectCurrentYearKistiMembers,
      errorLabel: 'Current-year kisti fetch error:',
      title: `${yearLabel} সালের কিস্তি রিপোর্ট`,
      subtitle: `${yearLabel} সালে বিতরণ করা ঋণের কিস্তি সংখ্যার ভিও-ভিত্তিক রিপোর্ট`,
      badgeText: (m) => `${yearLabel} এ ${m.countCurrentYear} টি কিস্তি`,
      badgeBg: '#fce7f3', badgeColor: '#be185d', badgeWeight: 800,
      phoneColor: '#4f46e5',
      actionColor: '#b45309', actionHoverBg: '#fef3c7',
      showInstallmentTotals: true,
      gradients: [
        ['#d97706', '#b45309'], ['#ec4899', '#be185d'], ['#4f46e5', '#7c3aed'],
        ['#059669', '#047857'], ['#0891b2', '#0e7490'],
      ],
      summaryCards: ({ filteredMembers, byVO, totalInstallments }) => [
        { icon: MdSchedule, label: `${yearLabel} এ মোট কিস্তি`, value: totalInstallments, g1: '#d97706', g2: '#b45309' },
        { icon: MdPeople, label: 'সদস্য সংখ্যা', value: filteredMembers.length, g1: '#ec4899', g2: '#be185d' },
        { icon: MdGroups, label: 'ভিও সংখ্যা', value: byVO.length, g1: '#4f46e5', g2: '#3730a3' },
      ],
      emptyText: `${yearLabel} সালে কোনো কিস্তি পাওয়া যায়নি`,
    },
  }
  return configs[variant]
}

// ── Overdue badge color (তারিখ-ভিত্তিক রিপোর্ট) ──────────
const getOverdueSeverity = (days) => {
  if (!days) return null
  if (days >= 15) return { bg: '#7f1d1d', border: '#991b1b', text: '#fff', label: 'জরুরি' }
  if (days >= 10) return { bg: '#dc2626', border: '#ef4444', text: '#fff', label: 'গুরুতর' }
  if (days >= 5) return { bg: '#ea580c', border: '#f97316', text: '#fff', label: 'মনোযোগ দিন' }
  return { bg: '#d97706', border: '#f59e0b', text: '#fff', label: 'সামান্য' }
}

const chipClass = 'text-[10px] font-bold rounded-md px-1.5 py-px'

// ── তারিখ-ভিত্তিক সদস্য row ──────────────────────────────
const DateKistiMemberRow = ({ member, config }) => {
  const targetDate = dhakaDatePlusDays(config.offsetDays)
  const isExpected = member.expected_payment_date === targetDate
  const isRegular = member.loan_payment_date === targetDate
  const days = getDaysOverdue(member.loan_payment_date)
  const sev = getOverdueSeverity(days)
  const DayIcon = config.icon

  return (
    <div
      className="grid grid-cols-[1fr_auto] gap-2 px-4 py-3 border-b border-slate-50 items-center"
      style={{ background: isExpected ? '#f0fdf4' : (days >= 30 ? '#fff9f9' : '#fff') }}
    >
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-sm text-slate-900">{member.full_name}</span>
          {member.is_confirmed && (
            <span className={`${chipClass} bg-emerald-50 text-emerald-500 flex items-center gap-0.5`}>
              <MdVerified className="text-[11px]" /> নিশ্চিত
            </span>
          )}
          {member.is_called && (
            <span className={`${chipClass} bg-blue-100 text-blue-800`}>কল হয়েছে</span>
          )}
          {isExpected && (
            <span className={`${chipClass} bg-green-100 text-green-800`}>{config.expectedBadge}</span>
          )}
          {isRegular && (
            <span className={chipClass} style={{ background: config.regularChipBg, color: config.regularChipColor }}>
              {config.regularBadge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-1 flex-wrap">
          {member.phone_number && (
            <span className="text-xs text-slate-500 flex items-center gap-[3px]">
              <MdPhone className="text-xs" />{member.phone_number}
            </span>
          )}
          <span className="text-xs text-slate-500 flex items-center gap-[3px]">
            <MdCalendarToday className="text-xs" />{formatDate(member.loan_payment_date)}
          </span>
          {member.loan_amount && (
            <span className="text-xs text-slate-500 flex items-center gap-[3px]">
              <MdAttachMoney className="text-xs" />{formatMoney(member.loan_amount)}
            </span>
          )}
        </div>
      </div>
      {days && sev && !isRegular && !isExpected && (
        <div
          className="rounded-[10px] px-2.5 py-[5px] text-center shrink-0 min-w-16"
          style={{ background: sev.bg, color: sev.text }}
        >
          <div className="text-lg font-extrabold leading-none">{days}</div>
          <div className="text-[9px] font-semibold mt-px opacity-90">দিন পূর্বে</div>
        </div>
      )}
      {isExpected && (
        <div className="bg-green-500 text-white rounded-[10px] px-2.5 py-[5px] text-center shrink-0 min-w-16">
          <MdCheckCircle className="text-xl" />
          <div className="text-[9px] font-bold mt-px">{config.dayLabel}</div>
        </div>
      )}
      {isRegular && (
        <div
          className="text-white rounded-[10px] px-2.5 py-[5px] text-center shrink-0 min-w-16"
          style={{ background: config.regularBadgeBg }}
        >
          <DayIcon className="text-xl" />
          <div className="text-[9px] font-bold mt-px">{config.dayLabel}</div>
        </div>
      )}
    </div>
  )
}

// ── ক্রম-ভিত্তিক সদস্য row ───────────────────────────────
const InstallmentKistiMemberRow = ({ member, config }) => (
  <div className="grid grid-cols-[1fr_auto] gap-2 px-4 py-3 border-b border-slate-100 bg-white items-center">
    <div>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-bold text-sm text-slate-900">{member.full_name}</span>
        {member.member_number && (
          <span className="bg-slate-900 text-slate-200 px-[7px] py-0.5 rounded-md text-[10px] font-bold">
            #{member.member_number}
          </span>
        )}
        {member.father_name && (
          <span className="text-[11px] text-slate-400">({member.father_name})</span>
        )}
      </div>
      <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-slate-500">
        {member.phone_number && (
          <a
            href={`tel:${member.phone_number}`}
            className="no-underline flex items-center gap-[3px] font-semibold"
            style={{ color: config.phoneColor }}
          >
            <MdPhone className="text-xs" />{member.phone_number}
          </a>
        )}
        {member.loan_disbursement_date && (
          <span className="flex items-center gap-[3px]">
            <MdCalendarToday className="text-xs text-green-600" />
            বিতরণ: {formatDate(member.loan_disbursement_date)}
          </span>
        )}
        {member.loan_amount && (
          <span className="flex items-center gap-[3px]">
            <MdAttachMoney className="text-xs text-emerald-600" />
            {formatMoney(member.loan_amount)}
          </span>
        )}
      </div>
    </div>
    <div className="text-right shrink-0">
      <span
        className="px-2.5 py-1 rounded-[10px] text-[11px] inline-block"
        style={{ background: config.badgeBg, color: config.badgeColor, fontWeight: config.badgeWeight }}
      >
        {config.badgeText(member)}
      </span>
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
  const [g1, g2] = config.gradients[idx % config.gradients.length]
  const voNumber = isDate ? vo.vo_number : (vo?.vo_number || members[0]?.vo_number)
  const DayIcon = config.icon

  return (
    <div
      className="bg-white rounded-[18px] overflow-hidden border border-[#e8edf3] shadow-[0_2px_12px_rgba(15,23,42,0.06)]"
      style={{ animation: `slideUp 0.35s ease-out ${idx * (isDate ? 0.06 : 0.05)}s both` }}
    >
      <div
        className="flex items-center gap-3 px-[1.1rem] py-4 cursor-pointer relative"
        style={{ background: `linear-gradient(135deg,${g1},${g2})` }}
        onClick={() => setExpanded(e => !e)}
      >
        <div className="w-[42px] h-[42px] rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <MdGroups className="text-white text-[22px]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-extrabold text-white leading-[1.2]">
            ভিও নং- {String(voNumber).padStart(2, '0')}
          </p>
          {vo?.vo_name && (
            <p className={`text-xs ${isDate ? 'text-white/75' : 'text-white/80'}`}>{vo.vo_name}</p>
          )}
        </div>
        {isDate ? (
          <div className="flex flex-col items-end gap-1">
            <div className="bg-white/25 rounded-full px-2.5 py-[3px] flex items-center gap-[5px]">
              <DayIcon className="text-white text-[13px]" />
              <span className="text-[13px] font-extrabold text-white">{members.length} জন</span>
            </div>
            {maxDays > 0 && sev && (
              <div className="bg-black/25 rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
                max {maxDays} দিন
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white/25 rounded-full px-2.5 py-[3px] text-[13px] font-extrabold text-white">
            {members.length} জন{config.showInstallmentTotals ? ` (${totalInstallments} কিস্তি)` : ''}
          </div>
        )}
        <div
          className={`shrink-0 transition-transform duration-200 ${isDate ? 'text-white/80' : 'text-white'}`}
          style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <MdExpandMore className="text-[22px]" />
        </div>
      </div>

      <div className={`flex ${expanded ? 'border-b border-slate-100' : ''}`}>
        <button
          onClick={() => navigateToVO(voNumber)}
          className="flex-1 flex items-center justify-center gap-1.5 p-[0.65rem] border-none border-b border-slate-100 bg-[#fafafa] text-[13px] font-bold cursor-pointer transition-colors"
          style={{ color: isDate ? '#4338ca' : config.actionColor }}
          onMouseEnter={e => e.currentTarget.style.background = isDate ? '#eef2ff' : config.actionHoverBg}
          onMouseLeave={e => e.currentTarget.style.background = '#fafafa'}
        >
          <MdChevronRight className="text-[17px]" />
          এই ভিও-তে যান
        </button>
        <button
          onClick={() => setExpanded(e => !e)}
          className="flex items-center justify-center gap-[5px] px-4 py-[0.65rem] border-none border-l border-slate-100 border-b bg-[#fafafa] text-slate-500 text-xs font-semibold cursor-pointer transition-colors"
          onMouseEnter={e => { if (isDate) e.currentTarget.style.background = '#f1f5f9' }}
          onMouseLeave={e => { if (isDate) e.currentTarget.style.background = '#fafafa' }}
        >
          {expanded
            ? <><MdExpandLess className="text-base" />লুকান</>
            : <><MdExpandMore className="text-base" />দেখুন</>}
        </button>
      </div>

      {expanded && (
        <div>
          {sorted.map(m => isDate
            ? <DateKistiMemberRow key={m.id} member={m} config={config} />
            : <InstallmentKistiMemberRow key={m.id} member={m} config={config} />)}
        </div>
      )}
    </div>
  )
}

// ── Summary card ────────────────────────────────────────
const SummaryCards = ({ cards, valueClass }) => (
  <>
    {cards.map(({ icon: CardIcon, label, value, g1, g2 }) => (
      <div
        key={label}
        className="rounded-2xl p-[0.9rem] text-center"
        style={{ background: `linear-gradient(135deg,${g1},${g2})`, boxShadow: `0 4px 16px ${g1}30` }}
      >
        <CardIcon className="text-white/80 text-xl mb-1" />
        <div className={`${valueClass} font-extrabold text-white leading-none`}>{value}</div>
        <div className="text-[11px] text-white/75 mt-1">{label}</div>
      </div>
    ))}
  </>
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

  return (
    <div className={`page-enter ${isLast ? 'pb-12' : ''}`}>
      {/* Header */}
      {isLast ? (
        <div className="flex items-center justify-between mb-[1.2rem] gap-2.5 flex-wrap">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-ghost p-2 rounded-xl"
              title="ড্যাশবোর্ডে ফিরুন"
            >
              <MdArrowBack className="text-xl" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900">{config.title}</h1>
                <span className="bg-gradient-to-br from-pink-500 to-pink-700 text-white text-[11px] font-bold px-[9px] py-0.5 rounded-full">
                  ১২তম মাস
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{config.subtitle}</p>
            </div>
          </div>
          <button
            onClick={fetchMembers}
            disabled={loading}
            className="btn-ghost px-[0.9rem] py-2 text-[13px]"
          >
            <MdRefresh className={`${loading ? 'spinner' : ''} text-base`} />
            রিফ্রেশ
          </button>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 mb-5 flex-wrap">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-[38px] h-[38px] rounded-[10px] border-[1.5px] border-slate-200 bg-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <MdArrowBack className="text-xl text-slate-600" />
          </button>
          <div className="flex-1">
            <h1 className="text-[22px] font-extrabold text-slate-900">{config.title}</h1>
            <p className="text-[13px] text-slate-500 mt-0.5">{config.subtitle}</p>
          </div>
          <button
            id={isDate ? 'refresh-kisti-btn' : undefined}
            onClick={fetchMembers}
            disabled={loading}
            className="btn-ghost px-[0.9rem] py-[0.6rem]"
          >
            <MdRefresh className={`${loading ? 'spinner' : ''} text-lg`} />
          </button>
        </div>
      )}

      {/* Summary */}
      {isLast ? (
        <div className="bg-gradient-to-br from-pink-500 to-pink-700 rounded-[18px] px-[1.4rem] py-[1.2rem] text-white mb-[1.2rem] shadow-[0_6px_24px_rgba(236,72,153,0.3)] flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-xs font-bold opacity-90">এই মাসে শেষ (১২তম) কিস্তি বিশিষ্ট মোট সদস্য</p>
            <div className="text-[32px] font-extrabold leading-[1.1] mt-1">
              {loading ? '...' : `${filteredMembers.length} জন`}
            </div>
            <p className="text-[11px] opacity-85 mt-1">মোট {byVO.length} টি ভিও গ্রুপে ছড়িয়ে আছে</p>
          </div>
          <div className="w-12 h-12 rounded-[14px] bg-white/20 flex items-center justify-center">
            <MdSchedule className="text-[26px] text-white" />
          </div>
        </div>
      ) : !loading && (
        <div className={`grid gap-2.5 mb-5 ${isDate ? 'grid-cols-3' : 'grid-cols-[repeat(auto-fit,minmax(130px,1fr))]'}`}>
          <SummaryCards
            valueClass={isDate ? 'text-[26px]' : 'text-2xl'}
            cards={isDate
              ? [
                  { icon: MdPeople, ...config.summaryFirst, value: members.length },
                  {
                    icon: MdWarning, label: 'মোট বকেয়া সদস্য',
                    value: members.filter(m => getDaysOverdue(m.loan_payment_date) > 0).length,
                    g1: '#dc2626', g2: '#991b1b',
                  },
                  { icon: MdGroups, label: 'মোট ভিও', value: byVO.length, g1: '#4f46e5', g2: '#7c3aed' },
                ]
              : config.summaryCards({ filteredMembers, byVO, totalInstallments })}
          />
        </div>
      )}

      {/* Search (ক্রম-ভিত্তিক রিপোর্টে) */}
      {!isDate && (isLast ? (
        <div className="relative mb-[1.2rem]">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="নাম, সদস্য নং, মোবাইল বা ভিও নং দিয়ে খুঁজুন..."
            className="input-field pl-10"
          />
        </div>
      ) : (
        <div className="mb-5">
          <div className="relative">
            <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="সদস্যের নাম, নম্বর বা ভিও দিয়ে খুঁজুন..."
              className="w-full py-2.5 pr-3.5 pl-[38px] rounded-[14px] border-[1.5px] border-slate-200 text-[13.5px] outline-none bg-white shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
            />
          </div>
        </div>
      ))}

      {/* Content */}
      {loading ? (
        isLast ? (
          <div className="text-center px-4 py-12">
            <div className="spinner w-9 h-9 mx-auto mb-4 border-pink-500 border-t-transparent" />
            <p className="text-slate-500">শেষ কিস্তির তথ্য লোড হচ্ছে...</p>
          </div>
        ) : (
          <div className={`grid ${isDate ? 'gap-[14px]' : 'gap-3'}`}>
            {[...Array(3)].map((_, i) => (
              <div key={i} className={`skeleton ${isDate ? 'h-[100px]' : 'h-20 rounded-2xl'}`} />
            ))}
          </div>
        )
      ) : isDate ? (
        <>
          {members.length === 0 && (
            <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                style={{ background: config.emptyGradient, border: `2px solid ${config.emptyBorder}` }}
              >
                <DayIcon className="text-[38px]" style={{ color: config.emptyIconColor }} />
              </div>
              <h3 className="text-xl font-extrabold mb-2" style={{ color: config.emptyTitleColor }}>
                {config.emptyTitle}
              </h3>
              <p className="text-sm text-slate-500">{config.emptyText}</p>
            </div>
          )}
          {byVO.length > 0 && (
            <>
              <div className="flex items-center gap-2 mb-2.5">
                <MdGroups className="text-lg" style={{ color: config.sectionColor }} />
                <p className="text-xs font-bold text-slate-600 uppercase tracking-[0.7px]">
                  {config.sectionLabel}
                </p>
                <div className="flex-1 h-px bg-slate-200" />
              </div>
              <div className="grid gap-[14px]">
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
        isLast ? (
          <div className="bg-white rounded-[18px] px-6 py-12 text-center border border-[#e8edf3]">
            <MdCheckCircle className="text-5xl text-pink-500 mb-3" />
            <h3 className="text-base font-bold text-slate-900">
              {search ? 'কোনো সদস্য খুঁজে পাওয়া যায়নি' : 'এই মাসে কোনো শেষ কিস্তি নেই'}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {search ? 'অন্য সার্চ টার্ম চেষ্টা করুন' : 'চলতি মাসে ঋণ নেওয়ার ১২তম মাস শেষ হওয়া কোনো বকেয়া কিস্তি নেই'}
            </p>
          </div>
        ) : (
          <div className="text-center px-4 py-16 bg-white rounded-[20px] border border-slate-200">
            <p className="text-[15px] font-bold text-slate-500">{config.emptyText}</p>
          </div>
        )
      ) : (
        <div className={`flex flex-col ${isLast ? 'gap-3' : 'gap-3.5'}`}>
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
