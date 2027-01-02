import React, { useState, useEffect } from 'react'
import {
  MdClose, MdPerson, MdGroups, MdBadge,
  MdCheck, MdArrowForward, MdSave, MdAttachMoney, MdNotes, MdEvent, MdInfo, MdPhone
} from 'react-icons/md'
import { useMembers } from '../hooks/useMembers'
import toast from 'react-hot-toast'

/**
 * Loan application form modal — navy/emerald redesign, form sections as
 * cards. Visual only: steps, fields, member autofill, validation and
 * submit payload are unchanged. Spacing is inline style (global reset
 * kills Tailwind spacing); focus styling is scoped under .lfm- classes.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const initialForm = {
  application_type: 'loan', // 'loan' or 'savings'
  member_name: '',
  vo_number: '',
  member_number: '',
  phone_number: '',
  loan_amount: '',
  loan_purpose: '',
  disbursement_date: '',
  notes: '',
  status: 'pending'
}

const labelStyle = {
  fontSize: 13.5, fontWeight: 600, color: '#334155',
  fontFamily: FONT, marginBottom: 6, display: 'block', lineHeight: 1.4,
}

const FormField = ({ label, icon: Icon, children }) => (
  <div style={{ marginBottom: 14, minWidth: 0 }}>
    <label style={labelStyle}>
      {Icon && <Icon style={{ fontSize: 15, marginRight: 5, verticalAlign: 'middle', color: EMERALD }} />}
      {label}
    </label>
    {children}
  </div>
)

const SectionCard = ({ icon: Icon, title, sub, children }) => (
  <section style={{
    background: '#fff', border: '1px solid #e6edf5', borderRadius: 16,
    padding: '16px 16px 4px', boxShadow: '0 2px 10px rgba(10,22,40,0.05)',
    boxSizing: 'border-box', minWidth: 0,
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, minWidth: 0 }}>
      <span style={{
        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
        background: 'linear-gradient(135deg,#0d1f3c,#123a6e)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 4px 10px rgba(13,31,60,0.22)',
      }}>
        <Icon style={{ fontSize: 18, color: '#6ee7b7' }} />
      </span>
      <div style={{ minWidth: 0 }}>
        <h3 style={{ fontSize: 15, fontWeight: 800, color: NAVY, fontFamily: FONT, lineHeight: 1.3 }}>{title}</h3>
        {sub && <p style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: FONT, marginTop: 1 }}>{sub}</p>}
      </div>
      <div aria-hidden="true" style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${GOLD}88, #e6edf5)`, marginLeft: 4 }} />
    </div>
    {children}
  </section>
)

const LoanFormModal = ({ isOpen, onClose, onSubmit, editData, voGroups }) => {
  const [form, setForm] = useState(initialForm)
  const [step, setStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)

  // Fetch members for selected VO
  const { members } = useMembers(form.vo_number ? parseInt(form.vo_number) : null)

  useEffect(() => {
    if (editData) {
      setForm({
        ...initialForm,
        ...editData,
        application_type: editData.application_type || 'loan',
        loan_amount: editData.loan_amount?.toString() || '',
      })
    } else {
      setForm(initialForm)
    }
    setStep(1)
  }, [editData, isOpen])

  if (!isOpen) return null

  const handleChange = (key, val) => {
    setForm(f => {
      const newForm = { ...f, [key]: val }
      if (key === 'vo_number') {
        newForm.member_name = ''
        newForm.member_number = ''
        newForm.phone_number = ''
      }
      return newForm
    })
  }

  const handleMemberSelect = (memberId) => {
    if (!memberId) {
      setForm(f => ({ ...f, member_name: '', member_number: '', phone_number: '' }))
      return
    }
    const member = members.find(m => m.id.toString() === memberId)
    if (member) {
      setForm(f => ({
        ...f,
        member_name: member.member_name || member.full_name || '',
        member_number: member.member_number || '',
        phone_number: member.phone_number || ''
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.vo_number) return toast.error('ভিও নম্বর দিন')
    if (!form.member_name || !form.member_name.trim()) return toast.error('সদস্যের নাম দিন')
    if (!form.loan_amount) return toast.error('টাকার পরিমাণ দিন')

    setSubmitting(true)
    try {
      const success = await onSubmit({
        ...form,
        loan_amount: form.loan_amount ? parseFloat(form.loan_amount) : null,
        vo_number: parseInt(form.vo_number),
        disbursement_date: form.disbursement_date || null
      })
      if (success) onClose()
    } catch (err) {
      console.error(err)
      toast.error('একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।')
    } finally {
      setSubmitting(false)
    }
  }

  const isLoan = form.application_type === 'loan'
  const accent = isLoan ? NAVY : EMERALD
  const accentGradient = isLoan
    ? 'linear-gradient(135deg,#123a6e,#0d1f3c)'
    : 'linear-gradient(135deg,#10b981,#059669)'

  const stepInfo = isLoan
    ? [
        { num: 1, title: 'ব্যক্তিগত', icon: MdPerson },
        { num: 2, title: 'লোন', icon: MdAttachMoney },
      ]
    : [
        { num: 1, title: 'ব্যক্তিগত', icon: MdPerson },
        { num: 2, title: 'উত্তোলন', icon: MdAttachMoney },
      ]

  return (
    <>
      <style>{`
        .lfm-input {
          width: 100%; height: 50px; box-sizing: border-box;
          padding: 0 14px; border-radius: 12px;
          border: 1.5px solid #dbe5f0; background: #f8fafc;
          font-size: 14.5px; font-family: 'Hind Siliguri', sans-serif;
          color: #0d1f3c; outline: none;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .lfm-input::placeholder { color: #94a3b8; }
        .lfm-input:focus {
          border-color: #059669; background: #fff;
          box-shadow: 0 0 0 3px rgba(5,150,105,0.14);
        }
        .lfm-input:disabled { opacity: 0.6; cursor: not-allowed; }
        textarea.lfm-input { height: auto; min-height: 84px; padding: 12px 14px; resize: vertical; line-height: 1.55; }
        .lfm-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .lfm-btn:active:not(:disabled) { transform: scale(0.985); }
        .lfm-overlay { align-items: center; padding: 16px; }
        @media (max-width: 640px) {
          .lfm-overlay { align-items: flex-end; padding: 0; }
          .lfm-sheet { border-radius: 20px 20px 0 0 !important; max-height: 94dvh !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lfm-sheet { animation: none !important; }
        }
      `}</style>
      <div className="lfm-overlay" style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', justifyContent: 'center', background: 'rgba(10,22,40,0.62)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', boxSizing: 'border-box', animation: 'fadeIn 0.2s ease-out' }} onClick={onClose}>
        <div className="lfm-sheet" style={{ background: '#f8fafc', width: '100%', maxWidth: 520, borderRadius: 20, maxHeight: '90dvh', display: 'flex', flexDirection: 'column', animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)', boxShadow: '0 24px 48px rgba(10,22,40,0.32)', overflow: 'hidden', boxSizing: 'border-box', minWidth: 0 }} onClick={e => e.stopPropagation()}>
          {/* Header */}
          <div style={{
            position: 'relative', overflow: 'hidden', flexShrink: 0,
            background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
            padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          }}>
            <div aria-hidden="true" style={{ position: 'absolute', top: -50, right: -30, width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
            <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <span style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MdAttachMoney style={{ fontSize: 21, color: '#6ee7b7' }} />
              </span>
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: 17.5, fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.3 }}>
                  {editData ? 'আবেদন সংশোধন' : 'নতুন আবেদন'}
                </h2>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', fontFamily: FONT, marginTop: 1 }}>ধাপ {step} / {stepInfo.length} — {stepInfo[step - 1].title} তথ্য</p>
              </div>
            </div>
            <button type="button" className="lfm-btn" aria-label="বন্ধ করুন" onClick={onClose} style={{ position: 'relative', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', width: 38, height: 38, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', cursor: 'pointer', flexShrink: 0, padding: 0, WebkitTapHighlightColor: 'transparent' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}>
              <MdClose style={{ fontSize: 20 }} />
            </button>
          </div>

          {/* Form Body */}
          <div style={{ padding: '18px 16px', overflowY: 'auto', flex: 1, boxSizing: 'border-box' }}>
            {/* Type Selector (Only on Step 1 and if not editing) */}
            {step === 1 && !editData && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 16, background: '#eef2f7', border: '1px solid #e6edf5', padding: 4, borderRadius: 14, boxSizing: 'border-box' }}>
                <button
                  type="button"
                  className="lfm-btn"
                  onClick={() => handleChange('application_type', 'loan')}
                  style={{ flex: 1, padding: '11px 10px', minHeight: 48, boxSizing: 'border-box', borderRadius: 11, border: 'none', background: isLoan ? 'linear-gradient(135deg,#123a6e,#0d1f3c)' : 'transparent', color: isLoan ? '#fff' : '#64748b', fontWeight: 700, fontSize: 14, fontFamily: FONT, cursor: 'pointer', transition: 'background 0.2s ease, color 0.2s ease', boxShadow: isLoan ? '0 6px 14px rgba(13,31,60,0.28)' : 'none', WebkitTapHighlightColor: 'transparent' }}
                >
                  লোন আবেদন
                </button>
                <button
                  type="button"
                  className="lfm-btn"
                  onClick={() => handleChange('application_type', 'savings')}
                  style={{ flex: 1, padding: '11px 10px', minHeight: 48, boxSizing: 'border-box', borderRadius: 11, border: 'none', background: !isLoan ? 'linear-gradient(135deg,#10b981,#059669)' : 'transparent', color: !isLoan ? '#fff' : '#64748b', fontWeight: 700, fontSize: 14, fontFamily: FONT, cursor: 'pointer', transition: 'background 0.2s ease, color 0.2s ease', boxShadow: !isLoan ? '0 6px 14px rgba(5,150,105,0.28)' : 'none', WebkitTapHighlightColor: 'transparent' }}
                >
                  সঞ্চয় উত্তোলন
                </button>
              </div>
            )}

            {/* Step Indicator */}
            <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 16, justifyContent: 'space-between', padding: '0 6px', boxSizing: 'border-box' }}>
              {stepInfo.map((s, idx) => (
                <React.Fragment key={s.num}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: step >= s.num ? accentGradient : '#eef2f7', border: step >= s.num ? 'none' : '1px solid #e6edf5', color: step >= s.num ? '#fff' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13.5, fontWeight: 800, fontFamily: FONT, boxShadow: step === s.num ? `0 0 0 4px ${isLoan ? 'rgba(13,31,60,0.12)' : 'rgba(5,150,105,0.16)'}` : 'none', transition: 'all 0.2s ease', boxSizing: 'border-box' }}>
                      {step > s.num ? <MdCheck style={{ fontSize: 18 }} /> : s.num}
                    </div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: step >= s.num ? accent : '#94a3b8', fontFamily: FONT }}>{s.title}</span>
                  </div>
                  {idx < stepInfo.length - 1 && <div aria-hidden="true" style={{ flex: 1, height: 2, borderRadius: 2, background: step > s.num ? accent : '#e2e8f0', margin: '16px 12px 0' }} />}
                </React.Fragment>
              ))}
            </div>

            {step === 1 && (
              <SectionCard icon={MdPerson} title="ব্যক্তিগত তথ্য" sub="ভিও ও সদস্যের বিবরণ">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
                  <FormField label="ভিও নম্বর *" icon={MdGroups}>
                    <select className="lfm-input" value={form.vo_number} onChange={e => handleChange('vo_number', e.target.value)}>
                      <option value="">সিলেক্ট</option>
                      {voGroups.map(v => <option key={v.id} value={v.vo_number}>VO-{v.vo_number}</option>)}
                    </select>
                  </FormField>

                  <div style={{ gridColumn: '1/-1', minWidth: 0 }}>
                    <FormField label="সদস্য নির্বাচন করুন" icon={MdPerson}>
                      <select
                        className="lfm-input"
                        onChange={e => handleMemberSelect(e.target.value)}
                        disabled={!form.vo_number}
                        value={members.find(m => m.member_number === form.member_number)?.id || ''}
                      >
                        <option value="">{form.vo_number ? 'তালিকা থেকে সদস্য নির্বাচন করুন (ঐচ্ছিক)' : 'প্রথমে ভিও নির্বাচন করুন'}</option>
                        {members.map(m => (
                          <option key={m.id} value={m.id}>{m.member_name || m.full_name} (নং: {m.member_number})</option>
                        ))}
                      </select>
                    </FormField>
                  </div>

                  <FormField label="সদস্য নম্বর *" icon={MdBadge}>
                    <input className="lfm-input" placeholder="সদস্য নং" value={form.member_number} onChange={e => handleChange('member_number', e.target.value)} />
                  </FormField>

                  <FormField label="মোবাইল নম্বর" icon={MdPhone}>
                    <input className="lfm-input" placeholder="০১XXXXXXXXX" value={form.phone_number} onChange={e => handleChange('phone_number', e.target.value)} />
                  </FormField>

                  <div style={{ gridColumn: '1/-1', minWidth: 0 }}>
                    <FormField label="সদস্যের নাম *" icon={MdPerson}>
                      <input className="lfm-input" placeholder="সদস্যের নাম লিখুন" value={form.member_name} onChange={e => handleChange('member_name', e.target.value)} />
                    </FormField>
                  </div>
                </div>
              </SectionCard>
            )}

            {step === 2 && (
              <SectionCard
                icon={MdAttachMoney}
                title={isLoan ? 'লোনের বিবরণ' : 'উত্তোলনের বিবরণ'}
                sub={isLoan ? 'পরিমাণ, তারিখ ও উদ্দেশ্য' : 'পরিমাণ ও প্রদানের তারিখ'}
              >
                <FormField label={isLoan ? "লোনের পরিমাণ (৳) *" : "উত্তোলনের পরিমাণ (৳) *"} icon={MdAttachMoney}>
                  <input type="number" className="lfm-input" value={form.loan_amount} onChange={e => handleChange('loan_amount', e.target.value)} />
                </FormField>
                <FormField label="প্রদানের তারিখ" icon={MdEvent}>
                  <input type="date" className="lfm-input" value={form.disbursement_date || ''} onChange={e => handleChange('disbursement_date', e.target.value)} />
                </FormField>
                {isLoan && (
                  <FormField label="লোনের উদ্দেশ্য" icon={MdInfo}>
                    <input className="lfm-input" placeholder="যেমন: ব্যবসা, কৃষি ইত্যাদি" value={form.loan_purpose} onChange={e => handleChange('loan_purpose', e.target.value)} />
                  </FormField>
                )}
                <FormField label="অতিরিক্ত নোট" icon={MdNotes}>
                  <textarea className="lfm-input" placeholder="নোট লিখুন..." value={form.notes} onChange={e => handleChange('notes', e.target.value)} />
                </FormField>
              </SectionCard>
            )}
          </div>

          {/* Footer */}
          <div style={{ background: '#fff', padding: '16px 20px', borderTop: '1px solid #e6edf5', display: 'flex', gap: 10, flexShrink: 0, boxSizing: 'border-box' }}>
            {step > 1 ? (
              <button type="button" className="lfm-btn" onClick={() => setStep(s => s - 1)} style={{ flex: 1, padding: '12px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: '1.5px solid #dbe5f0', background: '#fff', color: '#475569', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: FONT, WebkitTapHighlightColor: 'transparent' }} onMouseEnter={e => e.currentTarget.style.background = '#f1f5f9'} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>পিছনে</button>
            ) : (
              <button type="button" className="lfm-btn" onClick={onClose} style={{ flex: 1, padding: '12px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: '1.5px solid #dbe5f0', background: '#fff', color: '#dc2626', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: FONT, WebkitTapHighlightColor: 'transparent' }} onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>বাতিল</button>
            )}

            {step < stepInfo.length ? (
              <button type="button" className="lfm-btn" onClick={() => setStep(s => s + 1)} style={{ flex: 2, padding: '12px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: 'none', background: accentGradient, color: '#fff', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: FONT, boxShadow: isLoan ? '0 6px 16px rgba(13,31,60,0.28)' : '0 6px 16px rgba(5,150,105,0.28)', WebkitTapHighlightColor: 'transparent' }}>
                পরবর্তী ধাপ <MdArrowForward style={{ fontSize: 18 }} />
              </button>
            ) : (
              <button type="button" className="lfm-btn" onClick={handleSubmit} disabled={submitting} style={{ flex: 2, padding: '12px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', fontWeight: 800, fontSize: 14.5, cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.75 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: FONT, boxShadow: '0 6px 16px rgba(5,150,105,0.28)', WebkitTapHighlightColor: 'transparent' }}>
                <MdSave style={{ fontSize: 18 }} /> {submitting ? 'সেভ হচ্ছে...' : (editData ? 'আপডেট করুন' : 'আবেদন জমা দিন')}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default LoanFormModal
