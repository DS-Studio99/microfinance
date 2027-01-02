import React, { useState, useEffect } from 'react'
import { MdClose, MdSave, MdPendingActions } from 'react-icons/md'
import { todayDhaka } from '../lib/date'

/**
 * Collection form modal — navy/emerald redesign. Visual only: fields,
 * VO→member fetching, validation and submit payload are unchanged.
 * Spacing is inline style (global reset kills Tailwind spacing);
 * focus styling is scoped under .cfm- classes.
 */

const FONT = "'Hind Siliguri', sans-serif"
const GOLD = '#d9c07a'

const labelStyle = {
  display: 'block', fontSize: 13.5, fontWeight: 600, color: '#334155',
  fontFamily: FONT, marginBottom: 6, lineHeight: 1.4,
}

const CollectionFormModal = ({ isOpen, onClose, onSubmit, voGroups }) => {
  const [formData, setFormData] = useState({
    member_id: '',
    vo_number: '',
    transaction_date: todayDhaka(),
    prev_savings: '',
    current_savings: '',
    prev_installment: '',
    current_installment: '',
    bkash_number: '',
    khata_written: 'না'
  })

  const [members, setMembers] = useState([])
  const [loadingMembers, setLoadingMembers] = useState(false)
  const isSubmitting = false

  useEffect(() => {
    if (!isOpen) {
      setFormData({
        member_id: '',
        vo_number: '',
        transaction_date: todayDhaka(),
        prev_savings: '',
        current_savings: '',
        prev_installment: '',
        current_installment: '',
        bkash_number: '',
        khata_written: 'না'
      })
      setMembers([])
    }
  }, [isOpen])

  // Fetch members when VO changes
  useEffect(() => {
    if (formData.vo_number) {
      const fetchVOMembers = async () => {
        setLoadingMembers(true)
        try {
          const { supabase } = await import('../lib/supabase')
          const { data } = await supabase
            .from('members')
            .select('id, full_name, member_number')
            .eq('vo_number', formData.vo_number)
            .order('full_name')
          setMembers(data || [])
        } catch (err) {
          console.error(err)
        } finally {
          setLoadingMembers(false)
        }
      }
      fetchVOMembers()
    } else {
      setMembers([])
    }
  }, [formData.vo_number])

  if (!isOpen) return null

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.member_id) return
    const payload = {
      member_id: formData.member_id,
      transaction_date: formData.transaction_date,
      prev_savings: formData.prev_savings ? parseFloat(formData.prev_savings) : 0,
      current_savings: formData.current_savings ? parseFloat(formData.current_savings) : 0,
      prev_installment: formData.prev_installment ? parseFloat(formData.prev_installment) : 0,
      current_installment: formData.current_installment ? parseFloat(formData.current_installment) : 0,
      bkash_number: formData.bkash_number || null,
      khata_written: formData.khata_written === 'হ্যা',
    }
    const { error } = await onSubmit(payload)
    if (!error) onClose()
  }

  return (
    <>
      <style>{`
        .cfm-input {
          width: 100%; height: 50px; box-sizing: border-box;
          padding: 0 14px; border-radius: 12px;
          border: 1.5px solid #dbe5f0; background: #f8fafc;
          font-size: 14.5px; font-family: 'Hind Siliguri', sans-serif;
          color: #0d1f3c; outline: none;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .cfm-input::placeholder { color: #94a3b8; }
        .cfm-input:focus {
          border-color: #059669; background: #fff;
          box-shadow: 0 0 0 3px rgba(5,150,105,0.14);
        }
        .cfm-input:disabled { opacity: 0.6; cursor: not-allowed; }
        .cfm-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .cfm-btn:active:not(:disabled) { transform: scale(0.985); }
        .cfm-overlay { align-items: center; padding: 16px; }
        @media (max-width: 640px) {
          .cfm-overlay { align-items: flex-end; padding: 0; }
          .cfm-sheet { border-radius: 20px 20px 0 0 !important; max-height: 94dvh !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .cfm-sheet { animation: none !important; }
        }
      `}</style>
      <div className="cfm-overlay" style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(10, 22, 40, 0.62)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
        display: 'flex', justifyContent: 'center',
        zIndex: 1000, boxSizing: 'border-box',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        <div className="cfm-sheet" style={{
          background: '#fff', borderRadius: 20, width: '100%', maxWidth: 520,
          boxShadow: '0 24px 48px rgba(10,22,40,0.32)',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          maxHeight: '90dvh', animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          boxSizing: 'border-box', minWidth: 0,
        }}>
          {/* Header */}
          <div style={{
            position: 'relative', overflow: 'hidden', flexShrink: 0,
            background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
            padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
          }}>
            <div aria-hidden="true" style={{ position: 'absolute', top: -50, right: -30, width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
            <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <span style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MdPendingActions style={{ fontSize: 21, color: '#6ee7b7' }} />
              </span>
              <div style={{ minWidth: 0 }}>
                <h2 style={{ color: '#fff', fontSize: 17.5, fontWeight: 800, fontFamily: FONT, lineHeight: 1.3 }}>
                  নতুন কালেকশন এন্ট্রি
                </h2>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', fontFamily: FONT, marginTop: 1 }}>সঞ্চয় ও কিস্তির জমা পোস্টিং</p>
              </div>
            </div>
            <button type="button" className="cfm-btn" aria-label="বন্ধ করুন" onClick={onClose} style={{ position: 'relative', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', width: 38, height: 38, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', cursor: 'pointer', flexShrink: 0, padding: 0, WebkitTapHighlightColor: 'transparent' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}>
              <MdClose style={{ fontSize: 20 }} />
            </button>
          </div>

          {/* Body */}
          <div style={{ padding: '20px', overflowY: 'auto', boxSizing: 'border-box' }}>
            <form id="collection-form" onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>ভিও নম্বর নির্বাচন করুন *</label>
                  <select name="vo_number" value={formData.vo_number} onChange={handleChange} className="cfm-input" required>
                    <option value="">বাছাই করুন</option>
                    {(voGroups || []).map(vo => (
                      <option key={vo.id} value={vo.vo_number}>ভিও - {String(vo.vo_number).padStart(2, '0')} {vo.vo_name ? `(${vo.vo_name})` : ''}</option>
                    ))}
                  </select>
                </div>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>সদস্য নির্বাচন করুন *</label>
                  <select name="member_id" value={formData.member_id} onChange={handleChange} className="cfm-input" required disabled={!formData.vo_number || loadingMembers}>
                    <option value="">{loadingMembers ? 'লোড হচ্ছে...' : 'বাছাই করুন'}</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.full_name} {m.member_number ? `(#${m.member_number})` : ''}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>টাকা জমার তারিখ *</label>
                <input type="date" name="transaction_date" value={formData.transaction_date} onChange={handleChange} className="cfm-input" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>আগের মোট সঞ্চয়</label>
                  <input type="number" step="0.01" name="prev_savings" value={formData.prev_savings} onChange={handleChange} className="cfm-input" placeholder="০.০০" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>বর্তমান জমার সঞ্চয়</label>
                  <input type="number" step="0.01" name="current_savings" value={formData.current_savings} onChange={handleChange} className="cfm-input" placeholder="০.০০" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>আগের মোট কিস্তি</label>
                  <input type="number" step="0.01" name="prev_installment" value={formData.prev_installment} onChange={handleChange} className="cfm-input" placeholder="০.০০" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <label style={labelStyle}>বর্তমান জমার কিস্তি</label>
                  <input type="number" step="0.01" name="current_installment" value={formData.current_installment} onChange={handleChange} className="cfm-input" placeholder="০.০০" />
                </div>
              </div>

              <div>
                <label style={labelStyle}>বিকাশ / অন্যান্য মোবাইল নম্বর (যদি থাকে)</label>
                <input type="text" name="bkash_number" value={formData.bkash_number} onChange={handleChange} className="cfm-input" placeholder="যেমন: ০১৭..." />
              </div>

              <div>
                <label style={labelStyle}>বই লেখা হয়েছে? *</label>
                <select
                  name="khata_written"
                  value={formData.khata_written}
                  onChange={handleChange}
                  className="cfm-input"
                  required
                  style={{
                    color: formData.khata_written === 'হ্যা' ? '#047857' : '#b45309',
                    fontWeight: 700,
                  }}
                >
                  <option value="না" style={{ color: '#b45309' }}>না — বই লেখা হয়নি</option>
                  <option value="হ্যা" style={{ color: '#047857' }}>হ্যা — বই লেখা হয়েছে</option>
                </select>
              </div>

            </form>
          </div>

          {/* Footer */}
          <div style={{
            background: '#f8fafc', padding: '16px 20px', borderTop: '1px solid #e6edf5',
            display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0,
            boxSizing: 'border-box',
          }}>
            <button
              type="button"
              className="cfm-btn"
              onClick={onClose}
              style={{
                padding: '12px 22px', minHeight: 50, boxSizing: 'border-box',
                background: '#fff', color: '#475569', border: '1.5px solid #dbe5f0',
                borderRadius: 12, fontSize: 14, fontWeight: 700, fontFamily: FONT,
                cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
              }}
            >
              বাতিল
            </button>
            <button
              type="submit"
              form="collection-form"
              className="cfm-btn"
              disabled={isSubmitting}
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                padding: '12px 26px', minHeight: 50, boxSizing: 'border-box',
                background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff',
                border: 'none', borderRadius: 12, fontSize: 14.5, fontWeight: 700,
                fontFamily: FONT, cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.7 : 1,
                boxShadow: '0 6px 16px rgba(5,150,105,0.28)',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <MdSave style={{ fontSize: 18 }} />
              সেভ করুন
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export default CollectionFormModal
