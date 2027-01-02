import React, { useState, useRef, useEffect } from 'react'
import {
  MdCheckCircle, MdCancel, MdPhone, MdPhoneDisabled,
  MdEdit, MdDelete, MdLocationOn,
  MdWarning, MdMoreVert, MdCurrencyExchange,
  MdSchedule, MdNotes, MdVerified,
} from 'react-icons/md'
import { RiWhatsappFill } from 'react-icons/ri'
import { useAuthStore, canEditRow, canDeleteRow } from '../store/authStore'
import { todayDhaka } from '../lib/date'
import { formatAddress, formatDate, formatMoney, getDaysOverdue } from '../lib/memberFormat'

/**
 * Member card — professional navy/emerald redesign. Visual layer only:
 * ownership gating (canEditRow/canDeleteRow), toggles with confirm
 * popovers, mark-paid, phone/WhatsApp/IMO links and every displayed
 * field are unchanged. All padding/margin is inline style (global
 * unlayered reset in index.css kills Tailwind spacing utilities).
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'

const intlPhone = (phone) => {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('880')) return digits
  if (digits.startsWith('0')) return '880' + digits.slice(1)
  return '880' + digits
}

// ─────────────────────────────────────────
// Small confirm popover
// ─────────────────────────────────────────
const ConfirmPopover = ({ message, onConfirm, onCancel }) => (
  <div style={{
    position: 'absolute', bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)',
    zIndex: 200, background: 'linear-gradient(150deg,#0a1628,#0d1f3c)', color: '#fff',
    border: '1px solid rgba(217,192,122,0.35)',
    borderRadius: 13, padding: '10px 11px',
    boxShadow: '0 14px 32px rgba(10,22,40,0.38)',
    minWidth: 196, maxWidth: '78vw', boxSizing: 'border-box',
    animation: 'scaleUp 0.15s ease-out',
  }}>
    <div style={{ position: 'absolute', bottom: -5, left: '50%', transform: 'translateX(-50%) rotate(45deg)', width: 9, height: 9, background: '#0d1f3c', borderRight: '1px solid rgba(217,192,122,0.35)', borderBottom: '1px solid rgba(217,192,122,0.35)' }} />
    <p style={{ fontSize: 12, fontFamily: FONT, marginBottom: 8, textAlign: 'center', color: '#e2e8f0', lineHeight: 1.5 }}>{message}</p>
    <div style={{ display: 'flex', gap: 6 }}>
      <button type="button" onClick={onCancel} style={{ flex: 1, minHeight: 36, padding: '6px 0', borderRadius: 9, border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.06)', color: '#cbd5e1', cursor: 'pointer', fontSize: 12.5, fontWeight: 600, fontFamily: FONT }}>না</button>
      <button type="button" onClick={onConfirm} style={{ flex: 1, minHeight: 36, padding: '6px 0', borderRadius: 9, border: 'none', background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', cursor: 'pointer', fontSize: 12.5, fontWeight: 700, fontFamily: FONT, boxShadow: '0 5px 14px rgba(5,150,105,0.4)' }}>হ্যাঁ</button>
    </div>
  </div>
)

// ─────────────────────────────────────────
// Toggle Button (compact chip)
// ─────────────────────────────────────────
const chipStyle = (on, onColor) => {
  const tones = {
    red: { background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' },
    green: { background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' },
    blue: { background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' },
  }
  return {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    minHeight: 32, boxSizing: 'border-box',
    padding: '5px 10px', borderRadius: 999,
    cursor: 'pointer', fontSize: 11.5, fontFamily: FONT,
    fontWeight: 700, lineHeight: 1.35, whiteSpace: 'nowrap',
    transition: 'background 0.15s, border-color 0.15s, transform 0.12s',
    WebkitTapHighlightColor: 'transparent',
    ...(on ? (tones[onColor] || tones.blue) : { background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' }),
  }
}

const ToggleWithConfirm = ({ id, on, onColor, onClick, icon: Icon, label, confirmMsg }) => {
  const [pending, setPending] = useState(false)
  const ref = useRef()

  useEffect(() => {
    if (!pending) return
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setPending(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [pending])

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        id={id}
        type="button"
        aria-pressed={!!on}
        onClick={() => setPending(true)}
        style={chipStyle(on, onColor)}
      >
        <Icon style={{ fontSize: 13, flexShrink: 0 }} />{label}
      </button>
      {pending && (
        <ConfirmPopover
          message={confirmMsg}
          onConfirm={() => { setPending(false); onClick() }}
          onCancel={() => setPending(false)}
        />
      )}
    </div>
  )
}

const ActionWithConfirm = ({ onClick, icon: Icon, label, confirmMsg, colorTheme = 'green' }) => {
  const [pending, setPending] = useState(false)
  const ref = useRef()

  useEffect(() => {
    if (!pending) return
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setPending(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [pending])

  const colors = {
    green: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
    blue: { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' },
    gray: { bg: '#0d1f3c', text: '#fff', border: '#0d1f3c' }
  }[colorTheme]

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        onClick={() => setPending(true)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          minHeight: 32, boxSizing: 'border-box',
          padding: '5px 11px', borderRadius: 999, border: `1px solid ${colors.border}`,
          background: colors.bg, color: colors.text,
          cursor: 'pointer', fontSize: 11.5, fontFamily: FONT,
          fontWeight: 700, lineHeight: 1.35, whiteSpace: 'nowrap',
          boxShadow: colorTheme === 'gray' ? '0 5px 14px rgba(13,31,60,0.28)' : 'none',
          transition: 'background 0.15s, transform 0.12s',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <Icon style={{ fontSize: 13, flexShrink: 0 }} />{label}
      </button>
      {pending && (
        <ConfirmPopover
          message={confirmMsg}
          onConfirm={() => { setPending(false); onClick() }}
          onCancel={() => setPending(false)}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────
// 3-dot Menu
// ─────────────────────────────────────────
const ThreeDotMenu = ({ onEdit, onDelete, allowEdit, allowDelete }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef()

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const itemStyle = (color) => ({
    width: '100%', boxSizing: 'border-box',
    display: 'flex', alignItems: 'center', gap: 7,
    padding: '10px 13px', border: 'none', background: 'none',
    color, fontSize: 13, fontWeight: 600, fontFamily: FONT,
    cursor: 'pointer', textAlign: 'left', lineHeight: 1.4,
  })

  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        type="button"
        aria-label="সদস্যের অপশন"
        aria-expanded={open}
        onClick={e => { e.stopPropagation(); setOpen(o => !o) }}
        style={{
          width: 32, height: 32, boxSizing: 'border-box', padding: 0, borderRadius: 10,
          border: `1px solid ${open ? '#a7f3d0' : '#e2e8f0'}`,
          background: open ? '#ecfdf5' : '#fff',
          color: open ? EMERALD : '#64748b', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'background 0.15s, border-color 0.15s',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <MdMoreVert style={{ fontSize: 17 }} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 38, right: 0, zIndex: 300,
          background: '#fff', borderRadius: 13,
          boxShadow: '0 16px 36px rgba(10,22,40,0.20)',
          border: '1px solid #e6edf5', overflow: 'hidden', minWidth: 142,
          animation: 'scaleUp 0.15s ease-out',
        }}>
          {allowEdit && (
            <button type="button" onClick={() => { setOpen(false); onEdit() }} style={itemStyle(NAVY)}
              onMouseEnter={e => e.currentTarget.style.background = '#f0fdf9'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}>
              <MdEdit style={{ fontSize: 15, color: EMERALD }} />সম্পাদনা
            </button>
          )}
          {allowEdit && allowDelete && <div style={{ height: 1, background: '#f1f5f9', margin: '0 10px' }} />}
          {allowDelete && (
            <button type="button" onClick={() => { setOpen(false); onDelete() }} style={itemStyle('#b91c1c')}
              onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}>
              <MdDelete style={{ fontSize: 15 }} />মুছে ফেলুন
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────
// Main MemberCard
// ─────────────────────────────────────────
const MemberCard = ({ member, onEdit, onDelete, onToggleDue, onToggleCalled, onMarkPaid, onToggleConfirmed, onToggleLatePayer }) => {
  const authState = useAuthStore()
  const allowEdit = canEditRow(authState, member)
  const allowDelete = canDeleteRow(authState, member)
  const today = todayDhaka()
  const isToday = member.loan_payment_date === today
  const daysOverdue = getDaysOverdue(member.loan_payment_date)
  const hasExtraAmount = member.extra_amount && parseFloat(member.extra_amount) > 0
  const hasClearedDate = !!member.loan_cleared_date
  const hasExpectedDate = !!member.expected_payment_date
  const isPaidToday = member.last_paid_date === today
  const phones = [member.phone_number, member.phone_number_2, member.phone_number_3].filter(Boolean)
  const address = formatAddress(member)
  const initial = (member.full_name || '').trim().charAt(0) || '?'

  // Status indicator style
  const statusColor = hasClearedDate
    ? '#059669'
    : isPaidToday
      ? '#10b981'
      : isToday
        ? '#d97706'
        : daysOverdue && member.is_due
          ? '#dc2626'
          : null

  const statusPill = hasClearedDate
    ? { label: 'পরিশোধিত', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' }
    : isPaidToday
      ? { label: 'আজ পরিশোধ', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' }
      : isToday
        ? { label: 'আজ নির্ধারণ', bg: '#fffbeb', color: '#b45309', border: '#fde68a' }
        : daysOverdue && member.is_due
          ? { label: `+${daysOverdue} দিন`, bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' }
          : null

  const overdue = !!(daysOverdue && member.is_due)

  return (
    <div style={{
      background: '#fff', borderRadius: 16,
      border: statusColor ? `1.5px solid ${statusColor}66` : '1px solid #e6edf5',
      boxShadow: '0 2px 10px rgba(13,31,60,0.05)',
      overflow: 'hidden',
      transition: 'transform 0.18s ease, box-shadow 0.18s ease',
      position: 'relative', minWidth: 0, boxSizing: 'border-box',
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 26px rgba(13,31,60,0.11)' }}
      onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 2px 10px rgba(13,31,60,0.05)' }}
    >
      {/* Top accent: status colour, else navy→emerald with gold hairline */}
      <div style={{
        height: 3, width: '100%',
        background: statusColor
          ? `linear-gradient(90deg, ${statusColor}, ${statusColor}88)`
          : 'linear-gradient(90deg, #0d1f3c, #059669 65%, #d9c07a)',
      }} />

      <div style={{ padding: '12px 13px 11px' }}>

        {/* ── Header: avatar, name, badges & actions ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
          <div aria-hidden="true" style={{
            width: 42, height: 42, borderRadius: 13, flexShrink: 0,
            background: 'linear-gradient(140deg,#0a1628,#0d1f3c 60%,#0a3d3a 135%)',
            border: '1px solid rgba(217,192,122,0.5)',
            color: '#f5d08a', fontSize: 17, fontWeight: 800, fontFamily: FONT,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 6px 16px rgba(10,22,40,0.28)', lineHeight: 1,
          }}>
            {initial}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
              <h3 style={{ fontWeight: 800, fontSize: 15, color: NAVY, fontFamily: FONT, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.35 }}>
                {member.full_name}
              </h3>
              {member.is_confirmed && (
                <MdVerified style={{ fontSize: 15, color: '#10b981', flexShrink: 0 }} title="নিশ্চিত কিস্তি পাবো" />
              )}
            </div>
            {(member.father_name || address) && (
              <div style={{ fontSize: 11.5, color: '#64748b', fontFamily: FONT, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.45 }}>
                {member.father_name && <span>স্বামী/পিতা: {member.father_name}</span>}
                {member.father_name && address && <span style={{ color: '#cbd5e1', margin: '0 5px' }}>•</span>}
                {address && <span><MdLocationOn style={{ fontSize: 11.5, color: '#94a3b8', verticalAlign: 'middle', marginRight: 1 }} />{address}</span>}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', marginTop: 6 }}>
              <span style={{ background: '#0d1f3c', color: '#f5d08a', border: '1px solid rgba(217,192,122,0.45)', borderRadius: 999, padding: '2px 9px', fontSize: 10.5, fontWeight: 800, lineHeight: 1.45 }}>
                VO-{String(member.vo_number).padStart(2, '0')}
              </span>
              {member.member_number && (
                <span style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #e2e8f0', borderRadius: 999, padding: '2px 9px', fontSize: 10.5, fontWeight: 700, lineHeight: 1.45 }}>
                  #{member.member_number}
                </span>
              )}
              {statusPill && (
                <span style={{ background: statusPill.bg, color: statusPill.color, border: `1px solid ${statusPill.border}`, borderRadius: 999, padding: '2px 9px', fontSize: 10.5, fontWeight: 800, fontFamily: FONT, lineHeight: 1.45, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  {overdue && <MdWarning style={{ fontSize: 11 }} />}
                  {statusPill.label}
                </span>
              )}
            </div>
          </div>

          {(allowEdit || allowDelete) && (
            <ThreeDotMenu onEdit={() => onEdit(member)} onDelete={() => onDelete(member)} allowEdit={allowEdit} allowDelete={allowDelete} />
          )}
        </div>

        {/* ── Info box ── */}
        <div style={{ background: '#f8fafc', borderRadius: 13, padding: '9px 10px', marginBottom: 10, display: 'flex', flexDirection: 'column', gap: 8, border: '1px solid #eef2f7', boxSizing: 'border-box' }}>

          {/* Phones + quick contact */}
          {phones.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {phones.map((phoneObj, idx) => (
                <div key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#fff', padding: '4px 8px', borderRadius: 999, border: '1px solid #e2e8f0', boxSizing: 'border-box' }}>
                  <MdPhone style={{ fontSize: 12, color: EMERALD, flexShrink: 0 }} />
                  <a href={`tel:${phoneObj}`} style={{ fontSize: 12, color: NAVY, fontWeight: 700, textDecoration: 'none', lineHeight: 1.4 }}>
                    {phoneObj}
                  </a>
                  <a href={`https://wa.me/${intlPhone(phoneObj)}`} target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp" style={{ color: '#16a34a', display: 'inline-flex', alignItems: 'center', padding: '2px' }}>
                    <RiWhatsappFill style={{ fontSize: 15 }} />
                  </a>
                  <a href={`https://www.imo.im/chat?phone=${intlPhone(phoneObj)}`} target="_blank" rel="noreferrer" title="IMO" aria-label="IMO" style={{ color: '#0369a1', fontSize: 9.5, fontWeight: 900, textDecoration: 'none', background: '#e0f2fe', padding: '2px 5px', borderRadius: 999, lineHeight: 1.3 }}>
                    imo
                  </a>
                </div>
              ))}
            </div>
          )}

          {/* Loan / kisti date */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, background: '#fff', padding: '9px 11px', borderRadius: 11, border: '1px solid #edf2f7', boxSizing: 'border-box' }}>
            <div style={{ minWidth: 0 }}>
              <span style={{ fontSize: 10.5, color: '#94a3b8', display: 'block', fontFamily: FONT, fontWeight: 600, lineHeight: 1.45 }}>ঋণ (মাসিক কিস্তি)</span>
              <span style={{ fontSize: 14.5, fontWeight: 800, color: NAVY, fontFamily: FONT, lineHeight: 1.4, overflowWrap: 'anywhere' }}>
                {formatMoney(member.loan_amount)} {member.loan_amount > 0 && <span style={{ color: EMERALD, fontWeight: 800, fontSize: 12.5 }}>({formatMoney(member.loan_amount * 0.1)})</span>}
              </span>
            </div>
            <div style={{ textAlign: 'right', minWidth: 0 }}>
              <span style={{ fontSize: 10.5, color: overdue ? '#dc2626' : '#94a3b8', display: 'block', fontFamily: FONT, fontWeight: 600, lineHeight: 1.45 }}>
                কিস্তির তারিখ
              </span>
              <span style={{ fontSize: 13.5, color: overdue ? '#dc2626' : '#1e293b', fontWeight: 800, fontFamily: FONT, lineHeight: 1.4, whiteSpace: 'nowrap' }}>
                {formatDate(member.loan_payment_date)}
              </span>
            </div>
          </div>

          {/* Sub-dates row (expected / disbursement / cleared) */}
          {(hasExpectedDate || member.loan_disbursement_date || hasClearedDate) && (
            <div style={{ fontSize: 11.5, color: '#475569', fontFamily: FONT, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', lineHeight: 1.5 }}>
              {hasExpectedDate && <span style={{ color: '#0369a1', fontWeight: 700 }}>সম্ভাব্য: {formatDate(member.expected_payment_date)}</span>}
              {!hasExpectedDate && member.loan_disbursement_date && <span style={{ color: '#047857', fontWeight: 700 }}>বিতরণ: {formatDate(member.loan_disbursement_date)}</span>}
              {!hasExpectedDate && !member.loan_disbursement_date && hasClearedDate && <span style={{ color: '#047857', fontWeight: 700 }}>পরিশোধ: {formatDate(member.loan_cleared_date)}</span>}
            </div>
          )}

          {/* Extra amount */}
          {hasExtraAmount && (
            <div style={{ background: '#fffbeb', borderRadius: 10, padding: '7px 10px', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                <MdCurrencyExchange style={{ fontSize: 14, color: '#d97706', flexShrink: 0 }} />
                <span style={{ fontSize: 12.5, fontWeight: 800, color: '#92400e', fontFamily: FONT, lineHeight: 1.45 }}>
                  অতিরিক্ত: {formatMoney(member.extra_amount)}
                </span>
              </div>
              {member.extra_amount_date && (
                <span style={{ fontSize: 11, color: '#b45309', fontFamily: FONT, fontWeight: 600, textAlign: 'right' }}>
                  {formatDate(member.extra_amount_date)}
                </span>
              )}
            </div>
          )}

          {/* Extra note */}
          {member.extra_amount_note && (
            <div style={{ background: '#fffbeb', borderRadius: 10, padding: '7px 10px', border: '1px solid #fef3c7', display: 'flex', alignItems: 'flex-start', gap: 6, boxSizing: 'border-box' }}>
              <MdNotes style={{ fontSize: 13, color: '#b45309', flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: 11.5, color: '#78350f', fontFamily: FONT, lineHeight: 1.55, minWidth: 0, overflowWrap: 'anywhere' }}>{member.extra_amount_note}</span>
            </div>
          )}
        </div>

        {/* ── Status toggles ── */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <ToggleWithConfirm
            id={`toggle-due-${member.id}`}
            on={member.is_due}
            onColor="red"
            onClick={() => onToggleDue(member.id, !member.is_due)}
            label={member.is_due ? 'বকেয়া' : 'বকেয়া মুক্ত'}
            icon={member.is_due ? MdCancel : MdCheckCircle}
            confirmMsg={member.is_due ? 'বকেয়া পরিষ্কার করবেন?' : 'বকেয়া হিসেবে চিহ্নিত করবেন?'}
          />
          <ToggleWithConfirm
            id={`toggle-call-${member.id}`}
            on={member.is_called}
            onColor="blue"
            onClick={() => onToggleCalled(member.id, !member.is_called)}
            label={member.is_called ? 'কলড' : 'কল হয়নি'}
            icon={member.is_called ? MdPhone : MdPhoneDisabled}
            confirmMsg={member.is_called ? 'কলের চিহ্ন সরাবেন?' : 'কল সম্পন্ন হিসেবে চিহ্নিত করবেন?'}
          />
          {onToggleLatePayer && (
            <ToggleWithConfirm
              id={`toggle-late-${member.id}`}
              on={member.is_late_payer}
              onColor="red"
              onClick={() => onToggleLatePayer(member.id, !member.is_late_payer)}
              label={member.is_late_payer ? 'লেটকারী' : 'নিয়মিত'}
              icon={MdSchedule}
              confirmMsg={member.is_late_payer ? 'লেটকারীর তালিকা থেকে সরাবেন?' : 'নিয়মিত লেটকারী হিসেবে চিহ্নিত করবেন?'}
            />
          )}
          <ToggleWithConfirm
            id={`toggle-confirmed-${member.id}`}
            on={member.is_confirmed}
            onColor="green"
            onClick={() => onToggleConfirmed(member.id, !member.is_confirmed)}
            label={member.is_confirmed ? 'নিশ্চিত' : 'নিশ্চিত'}
            icon={MdVerified}
            confirmMsg={member.is_confirmed ? 'নিশ্চিত মার্ক সরাবেন?' : 'নিশ্চিত পাবো হিসেবে চিহ্নিত করবেন?'}
          />
          {onMarkPaid && (member.loan_payment_date || member.expected_payment_date) && !member.loan_cleared_date && (
            <ActionWithConfirm
              onClick={() => onMarkPaid(member)}
              label="পরিশোধ"
              icon={MdCheckCircle}
              confirmMsg="কিস্তি পরিশোধ নিশ্চিত করবেন? তারিখ আগামী মাসের জন্য আপডেট হবে।"
              colorTheme="gray"
            />
          )}
        </div>

      </div>
    </div>
  )
}

export default MemberCard
