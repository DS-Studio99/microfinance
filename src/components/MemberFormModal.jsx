import React, { useState } from 'react'
import {
  MdClose, MdPerson, MdPhone, MdAttachMoney, MdWarning,
  MdLocationOn, MdCurrencyExchange, MdSchedule,
  MdCalendarToday, MdNotes
} from 'react-icons/md'

/**
 * Member add/edit modal — professional navy/emerald redesign.
 * Visual layer only: fields, validation, submit payload, toggle
 * behavior and open/close handling are unchanged.
 * All padding/margin is inline style (global unlayered reset in
 * index.css kills Tailwind spacing utilities); the scoped <style>
 * below only carries focus rings and responsive shell/grid rules.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const defaultForm = {
  full_name: '', father_name: '',
  member_number: '',
  village: '',
  phone_number: '', phone_number_2: '', phone_number_3: '',
  vo_number: '',
  loan_amount: '', is_due: false, is_called: false,
  loan_payment_date: '',
  loan_disbursement_date: '',
  expected_payment_date: '',
  extra_amount: '',
  extra_amount_date: '',
  extra_amount_note: '',
  is_late_payer: false,
}

// ── Sub-components ─────────────────────────────────────
const SectionLabel = ({ icon: Icon, label, tone = 'navy' }) => {
  const amber = tone === 'amber'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 11, minWidth: 0 }}>
      <div style={{
        width: 30, height: 30, borderRadius: 9, flexShrink: 0,
        background: amber ? '#fef3c7' : 'linear-gradient(135deg,#0d1f3c,#123a3a)',
        border: `1px solid ${amber ? '#fde68a' : 'rgba(217,192,122,0.4)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon style={{ color: amber ? '#b45309' : '#6ee7b7', fontSize: 16 }} />
      </div>
      <span style={{ fontSize: 13.5, fontWeight: 800, color: amber ? '#92400e' : NAVY, fontFamily: FONT, lineHeight: 1.4, whiteSpace: 'nowrap' }}>{label}</span>
      <div aria-hidden="true" style={{ flex: 1, height: 1, minWidth: 12, background: amber ? 'linear-gradient(90deg,#fde68a,transparent)' : `linear-gradient(90deg, ${GOLD}99, #e6edf5)` }} />
    </div>
  )
}

const Field = ({ label, required, error, hint, children }) => (
  <div style={{ minWidth: 0 }}>
    <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#334155', fontFamily: FONT, marginBottom: 6, lineHeight: 1.45 }}>
      {label} {required && <span style={{ color: '#dc2626' }}>*</span>}
      {hint && <span style={{ color: '#94a3b8', fontWeight: 500, marginLeft: 4, fontSize: 11.5 }}>({hint})</span>}
    </label>
    {children}
    {error && <p style={{ color: '#dc2626', fontSize: 12, marginTop: 5, fontFamily: FONT, lineHeight: 1.45 }}>{error}</p>}
  </div>
)

const ToggleRow = ({ label, icon: Icon, color, checked, onChange, id }) => {
  const tones = {
    red: { bg: '#fef2f2', border: '#fecaca', iconBg: '#fee2e2', main: '#dc2626', track: 'linear-gradient(135deg,#ef4444,#dc2626)', shadow: 'rgba(220,38,38,0.3)' },
    green: { bg: '#ecfdf5', border: '#a7f3d0', iconBg: '#d1fae5', main: EMERALD, track: 'linear-gradient(135deg,#10b981,#059669)', shadow: 'rgba(5,150,105,0.3)' },
    blue: { bg: '#f0f9ff', border: '#bae6fd', iconBg: '#e0f2fe', main: '#0369a1', track: 'linear-gradient(135deg,#0284c7,#0369a1)', shadow: 'rgba(3,105,161,0.3)' },
  }
  const t = tones[color] || tones.blue
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
      padding: '10px 13px', borderRadius: 14, boxSizing: 'border-box', minWidth: 0,
      background: checked ? t.bg : '#f8fafc',
      border: `1.5px solid ${checked ? t.border : '#e2e8f0'}`,
      transition: 'background 0.2s, border-color 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
        <span style={{
          width: 34, height: 34, borderRadius: 10, flexShrink: 0,
          background: checked ? t.iconBg : '#eef2f6',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'background 0.2s',
        }}>
          <Icon style={{ fontSize: 17, color: checked ? t.main : '#94a3b8' }} />
        </span>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: '#1e293b', fontFamily: FONT, lineHeight: 1.4 }}>{label}</span>
      </div>
      <label style={{ position: 'relative', display: 'inline-block', cursor: 'pointer', flexShrink: 0 }}>
        <input id={id} type="checkbox" checked={checked} onChange={onChange} style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }} />
        <div style={{
          width: 50, height: 29, borderRadius: 999, position: 'relative',
          background: checked ? t.track : '#cbd5e1',
          boxShadow: checked ? `0 4px 12px ${t.shadow}` : 'inset 0 1px 3px rgba(15,23,42,0.15)',
          transition: 'background 0.25s, box-shadow 0.25s',
        }}>
          <div style={{ position: 'absolute', top: 3, left: 3, width: 23, height: 23, borderRadius: '50%', background: '#fff', boxShadow: '0 2px 6px rgba(15,23,42,0.25)', transition: 'transform 0.25s cubic-bezier(0.4,0,0.2,1)', transform: checked ? 'translateX(21px)' : 'none' }} />
        </div>
      </label>
    </div>
  )
}

// ── Main ───────────────────────────────────────────────
// form-এর প্রাথমিক মান editData থেকে সরাসরি নেওয়া হয়; modal খুললে/
// সদস্য বদলালে key বদলে নতুন করে mount হয় (effect-এ setState নয়)
const initialForm = (editData, defaultVONumber) => editData ? {
  full_name: editData.full_name || '',
  father_name: editData.father_name || '',
  member_number: editData.member_number || '',
  village: editData.village || '',
  phone_number: editData.phone_number || '',
  phone_number_2: editData.phone_number_2 || '',
  phone_number_3: editData.phone_number_3 || '',
  vo_number: editData.vo_number || '',
  loan_amount: editData.loan_amount || '',
  is_due: editData.is_due || false,
  is_called: editData.is_called || false,
  loan_payment_date: editData.loan_payment_date || '',
  loan_disbursement_date: editData.loan_disbursement_date || '',
  expected_payment_date: editData.expected_payment_date || '',
  extra_amount: editData.extra_amount || '',
  extra_amount_date: editData.extra_amount_date || '',
  extra_amount_note: editData.extra_amount_note || '',
  is_late_payer: editData.is_late_payer || false,
} : { ...defaultForm, vo_number: defaultVONumber || '' }

const MemberForm = ({ onClose, onSubmit, editData, voGroups, defaultVONumber }) => {
  const [form, setForm] = useState(() => initialForm(editData, defaultVONumber))
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const isEdit = !!editData

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm(p => ({ ...p, [name]: type === 'checkbox' ? checked : value }))
    if (errors[name]) setErrors(p => ({ ...p, [name]: '' }))
  }

  const validate = () => {
    const errs = {}
    if (!form.full_name.trim()) errs.full_name = 'পূর্ণ নাম আবশ্যক'
    if (!form.vo_number) errs.vo_number = 'ভিও নম্বর আবশ্যক'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setLoading(true)
    await onSubmit({
      ...form,
      member_number: form.member_number || null,
      vo_number: parseInt(form.vo_number),
      loan_amount:   form.loan_amount   ? parseFloat(form.loan_amount)   : null,
      extra_amount:  form.extra_amount  ? parseFloat(form.extra_amount)  : null,
      loan_payment_date:      form.loan_payment_date      || null,
      loan_disbursement_date: form.loan_disbursement_date || null,
      expected_payment_date:  form.expected_payment_date  || null,
      extra_amount_date:     form.extra_amount_date     || null,
      extra_amount_note:     form.extra_amount_note     || null,
    })
    setLoading(false)
    onClose()
  }

  const inputBase = {
    width: '100%', height: 50, boxSizing: 'border-box',
    background: '#f8fafc', border: '1.5px solid #dbe5f0', borderRadius: 13,
    padding: '0 14px', fontSize: 14, color: '#1e293b', fontFamily: FONT,
    outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
  }

  const inp = (field, extraStyle = {}) => ({
    className: `mfm-input${errors[field] ? ' mfm-error' : ''}`,
    name: field, value: form[field], onChange: handleChange,
    style: { ...inputBase, ...extraStyle },
  })

  return (
    <div
      className="mfm-backdrop"
      style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', justifyContent: 'center', background: 'rgba(10,22,40,0.68)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <style>{`
        .mfm-backdrop { align-items: flex-end; }
        .mfm-shell { border-radius: 20px 20px 0 0; max-height: 95dvh; }
        .mfm-grid2 { grid-template-columns: 1fr 1fr; }
        @media (max-width: 520px) { .mfm-grid2 { grid-template-columns: 1fr; } }
        @media (min-width: 640px) {
          .mfm-backdrop { align-items: center; }
          .mfm-shell { border-radius: 20px; max-height: 92dvh; width: calc(100% - 32px); }
        }
        .mfm-input:focus {
          border-color: #10b981 !important;
          background: #fff !important;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.16);
        }
        .mfm-input::placeholder { color: #94a3b8; }
        .mfm-input.mfm-error { border-color: #fca5a5 !important; background: #fff5f5 !important; box-shadow: none; }
        .mfm-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .mfm-btn:active:not(:disabled) { transform: scale(0.985); }
        @media (prefers-reduced-motion: reduce) { .mfm-shell { animation: none !important; } }
      `}</style>

      <div className="mfm-shell" style={{
        background: '#fff', width: '100%', maxWidth: 680,
        display: 'flex', flexDirection: 'column',
        animation: 'slideUp 0.3s cubic-bezier(0.22,1,0.36,1)',
        boxShadow: '0 24px 60px rgba(10,22,40,0.42)',
        overflow: 'hidden', boxSizing: 'border-box', minWidth: 0,
      }}>
        {/* Header */}
        <div style={{
          position: 'relative', overflow: 'hidden', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          padding: '15px clamp(14px, 4vw, 20px)',
          background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 58%,#0a2e2a 135%)',
        }}>
          <div aria-hidden="true" style={{ position: 'absolute', top: -55, right: -35, width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.24), transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, background: `linear-gradient(90deg, transparent, ${GOLD}, rgba(52,211,153,0.55), transparent)` }} />
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12, flexShrink: 0,
              background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(110,231,183,0.35)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MdPerson style={{ color: '#6ee7b7', fontSize: 21 }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 800, color: '#f8fafc', fontFamily: FONT, lineHeight: 1.35 }}>
                {isEdit ? 'সদস্য সম্পাদনা' : 'নতুন সদস্য যোগ করুন'}
              </h2>
              <p style={{ fontSize: 12, color: 'rgba(203,225,219,0.85)', fontFamily: FONT, marginTop: 1, lineHeight: 1.45 }}>
                {isEdit ? 'তথ্য পরিবর্তন করুন' : 'নতুন সদস্যের তথ্য দিন'}
              </p>
            </div>
          </div>
          <button id="close-modal-btn" type="button" aria-label="বন্ধ করুন" onClick={onClose} className="mfm-btn" style={{
            position: 'relative', width: 38, height: 38, boxSizing: 'border-box', padding: 0,
            borderRadius: 11, border: '1px solid rgba(255,255,255,0.18)',
            background: 'rgba(255,255,255,0.08)', color: '#e2e8f0',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            flexShrink: 0, WebkitTapHighlightColor: 'transparent',
          }}>
            <MdClose style={{ fontSize: 19 }} />
          </button>
        </div>

        {/* Scroll body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1, minHeight: 0, padding: '16px clamp(14px, 4vw, 20px) 8px', boxSizing: 'border-box' }}>

          {/* ── Personal ── */}
          <div style={{ marginBottom: 18 }}>
            <SectionLabel icon={MdPerson} label="ব্যক্তিগত তথ্য" />
            <div className="mfm-grid2" style={{ display: 'grid', gap: 11 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <Field label="পূর্ণ নাম" required error={errors.full_name}>
                  <input id="field-full-name" {...inp('full_name')} placeholder="সদস্যের পূর্ণ নাম" />
                </Field>
              </div>
              <Field label="সদস্য নাম্বার" hint="অনন্য পরিচয় নম্বর">
                <div style={{ position: 'relative' }}>
                  <span style={{
                    position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
                    fontSize: 14, fontWeight: 800, color: form.member_number ? EMERALD : '#cbd5e1',
                    pointerEvents: 'none', lineHeight: 1,
                  }}>#</span>
                  <input
                    id="field-member-number"
                    {...inp('member_number', {
                      paddingLeft: 28,
                      background: form.member_number ? '#f0fdf9' : '#f8fafc',
                      borderColor: form.member_number ? '#a7f3d0' : '#dbe5f0',
                      fontWeight: form.member_number ? 700 : 400,
                      color: form.member_number ? NAVY : '#1e293b',
                    })}
                    placeholder="যেমন: ০০১, M-২৫"
                  />
                </div>
              </Field>
              <Field label="স্বামী/পিতার নাম">
                <input id="field-father-name" {...inp('father_name')} placeholder="স্বামী বা পিতার নাম" />
              </Field>
              <Field label="প্রধান মোবাইল নম্বর">
                <input id="field-phone" {...inp('phone_number')} placeholder="০১XXXXXXXXX" type="tel" />
              </Field>
              <Field label="বিকল্প মোবাইল নম্বর ১">
                <input id="field-phone-2" {...inp('phone_number_2')} placeholder="০১XXXXXXXXX" type="tel" />
              </Field>
              <Field label="বিকল্প মোবাইল নম্বর ২">
                <input id="field-phone-3" {...inp('phone_number_3')} placeholder="০১XXXXXXXXX" type="tel" />
              </Field>
            </div>
          </div>

          {/* ── Address ── */}
          <div style={{ marginBottom: 18 }}>
            <SectionLabel icon={MdLocationOn} label="ঠিকানা" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 11 }}>
              <Field label="সদস্য ঠিকানা"><input id="field-village" {...inp('village')} placeholder="সম্পূর্ণ ঠিকানা লিখুন" /></Field>
            </div>
          </div>

          {/* ── VO & Loan ── */}
          <div style={{ marginBottom: 18 }}>
            <SectionLabel icon={MdAttachMoney} label="ঋণ তথ্য" />
            <div className="mfm-grid2" style={{ display: 'grid', gap: 11 }}>

              <Field label="ভিও নম্বর" required error={errors.vo_number}>
                <select id="field-vo-number" {...inp('vo_number', { cursor: defaultVONumber ? 'not-allowed' : 'pointer', fontWeight: form.vo_number ? 700 : 400 })} disabled={!!defaultVONumber}>
                  <option value="">ভিও নির্বাচন করুন</option>
                  {voGroups?.map(vo => (
                    <option key={vo.id} value={vo.vo_number}>
                      VO-{String(vo.vo_number).padStart(2, '0')} {vo.vo_name ? `(${vo.vo_name})` : ''}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="ঋণের পরিমাণ (৳)">
                <input id="field-loan-amount" {...inp('loan_amount')} type="number" placeholder="পরিমাণ" />
              </Field>

              {/* Kisti date */}
              <Field label="কিস্তির নির্ধারিত তারিখ">
                <input id="field-loan-date" {...inp('loan_payment_date', {
                  borderColor: form.loan_payment_date && new Date(form.loan_payment_date) < new Date() ? '#fca5a5' : '#dbe5f0',
                  background: form.loan_payment_date && new Date(form.loan_payment_date) < new Date() ? '#fff5f5' : '#f8fafc',
                })} type="date" />
              </Field>

              {/* Expected payment date */}
              <Field label="কিস্তি পাওয়ার সম্ভব্য তারিখ" hint="কল পরবর্তী তারিখ">
                <div style={{ position: 'relative' }}>
                  <input id="field-expected-date" {...inp('expected_payment_date', {
                    paddingRight: 38,
                    background: form.expected_payment_date ? '#f0f9ff' : '#f8fafc',
                    borderColor: form.expected_payment_date ? '#bae6fd' : '#dbe5f0',
                  })} type="date" />
                  <MdSchedule style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: form.expected_payment_date ? '#0369a1' : '#94a3b8', fontSize: 17, pointerEvents: 'none' }} />
                </div>
              </Field>

              {/* Loan disbursement date */}
              <Field label="ঋণ বিতরণের তারিখ" hint="বিতরণের তারিখ">
                <div style={{ position: 'relative' }}>
                  <input id="field-loan-disbursement-date" {...inp('loan_disbursement_date', {
                    paddingRight: 38,
                    background: form.loan_disbursement_date ? '#f0fdf9' : '#f8fafc',
                    borderColor: form.loan_disbursement_date ? '#a7f3d0' : '#dbe5f0',
                  })} type="date" />
                  <MdCalendarToday style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: form.loan_disbursement_date ? EMERALD : '#94a3b8', fontSize: 17, pointerEvents: 'none' }} />
                </div>
              </Field>
            </div>
          </div>

          {/* ── Extra amount block ── */}
          <div style={{ marginBottom: 18, background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 16, padding: '14px clamp(11px, 3vw, 15px)', boxSizing: 'border-box' }}>
            <SectionLabel icon={MdCurrencyExchange} label="অতিরিক্ত পাওনা" tone="amber" />
            <div className="mfm-grid2" style={{ display: 'grid', gap: 11 }}>
              <Field label="পাওনার পরিমাণ (৳)">
                <input id="field-extra-amount" {...inp('extra_amount', {
                  background: form.extra_amount ? '#fef9c3' : '#fff',
                  borderColor: form.extra_amount ? '#f59e0b' : '#fde68a',
                  fontWeight: form.extra_amount ? 700 : 400,
                })} type="number" placeholder="পরিমাণ" />
              </Field>
              <Field label="পাওনার তারিখ">
                <input id="field-extra-amount-date" {...inp('extra_amount_date', {
                  background: form.extra_amount_date ? '#fef9c3' : '#fff',
                  borderColor: form.extra_amount_date ? '#f59e0b' : '#fde68a',
                })} type="date" />
              </Field>
              <div style={{ gridColumn: '1 / -1' }}>
                <Field label="নোট / বিবরণ">
                  <div style={{ position: 'relative' }}>
                    <MdNotes style={{ position: 'absolute', left: 13, top: 14, color: '#d97706', fontSize: 16, pointerEvents: 'none' }} />
                    <textarea
                      id="field-extra-note"
                      name="extra_amount_note"
                      value={form.extra_amount_note}
                      onChange={handleChange}
                      placeholder="পাওনার কারণ বা বিস্তারিত বিবরণ লিখুন..."
                      rows={2}
                      className="mfm-input"
                      style={{
                        fontFamily: FONT,
                        width: '100%', boxSizing: 'border-box', minHeight: 50,
                        padding: '12px 14px 12px 38px',
                        border: '1.5px solid #fde68a', borderRadius: 13,
                        fontSize: 14, color: '#1e293b', lineHeight: 1.55,
                        resize: 'vertical', outline: 'none',
                        background: form.extra_amount_note ? '#fef9c3' : '#fff',
                        transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
                      }}
                    />
                  </div>
                </Field>
              </div>
            </div>
          </div>

          {/* ── Status toggles ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 10 }}>
            <ToggleRow id="field-is-due" label="বকেয়া আছে" icon={MdWarning} color="red"
              checked={form.is_due} onChange={e => setForm(p => ({ ...p, is_due: e.target.checked }))} />
            <ToggleRow id="field-is-late-payer" label="নিয়মিত লেটকারী" icon={MdSchedule} color="red"
              checked={form.is_late_payer} onChange={e => setForm(p => ({ ...p, is_late_payer: e.target.checked }))} />
            <ToggleRow id="field-is-called" label="কল করা হয়েছে" icon={MdPhone} color="green"
              checked={form.is_called} onChange={e => setForm(p => ({ ...p, is_called: e.target.checked }))} />
          </div>
        </form>

        {/* Footer */}
        <div style={{
          display: 'flex', gap: 10, flexShrink: 0,
          padding: '13px clamp(14px, 4vw, 20px) calc(13px + env(safe-area-inset-bottom, 0px))',
          borderTop: '1px solid #eef2f7', background: '#fbfcfe', boxSizing: 'border-box',
        }}>
          <button id="cancel-form-btn" type="button" onClick={onClose} className="mfm-btn" style={{
            flex: 1, minHeight: 52, boxSizing: 'border-box', padding: '0 14px',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: '#fff', border: '1.5px solid #dbe5f0', borderRadius: 13,
            color: '#475569', cursor: 'pointer',
            fontSize: 14.5, fontWeight: 700, fontFamily: FONT,
            transition: 'background 0.2s, transform 0.15s', WebkitTapHighlightColor: 'transparent',
          }}>বাতিল</button>
          <button id="submit-form-btn" type="submit" onClick={handleSubmit} disabled={loading} className="mfm-btn" style={{
            flex: 1, minHeight: 52, boxSizing: 'border-box', padding: '0 14px',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: 13,
            color: '#fff', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.75 : 1,
            fontSize: 14.5, fontWeight: 700, fontFamily: FONT,
            boxShadow: '0 8px 20px rgba(5,150,105,0.32)',
            transition: 'opacity 0.2s, transform 0.15s', WebkitTapHighlightColor: 'transparent',
          }}>
            {loading
              ? <><span className="spinner" style={{ width: 17, height: 17, flexShrink: 0, border: '2.5px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} />সংরক্ষণ হচ্ছে...</>
              : isEdit ? 'আপডেট করুন' : 'সদস্য যোগ করুন'}
          </button>
        </div>
      </div>
    </div>
  )
}

const MemberFormModal = ({ isOpen, editData, defaultVONumber, ...rest }) => {
  if (!isOpen) return null
  return (
    <MemberForm
      key={editData?.id ?? `new-${defaultVONumber || ''}`}
      editData={editData}
      defaultVONumber={defaultVONumber}
      {...rest}
    />
  )
}

export default MemberFormModal
