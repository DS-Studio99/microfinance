import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import {
  MdArrowBack, MdCheckCircle, MdPendingActions,
  MdHistory, MdAdd, MdDelete, MdEdit,
  MdKeyboardArrowDown, MdKeyboardArrowUp, MdInfo, MdWarning, MdCalendarToday, MdPhone
} from 'react-icons/md'
import LoanFormModal from '../components/LoanFormModal'
import BrandEmblem from '../components/BrandEmblem'
import { useAuthStore, canEditRow, canDeleteRow } from '../store/authStore'
import { DHAKA_TIME_ZONE } from '../lib/date'

/**
 * New loan applications — professional navy/emerald redesign matching
 * Dashboard/Settings. Visual only: queries, add/edit/delete/complete,
 * ownership gating, confirms and toasts are unchanged.
 * All spacing is inline style (global reset kills Tailwind spacing).
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText, confirmColor, loading }) => {
  if (!isOpen) return null
  const isRed = confirmColor === 'red'
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 110, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', background: 'rgba(10,22,40,0.62)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', boxSizing: 'border-box' }} onClick={onClose}>
      <div style={{ background: '#fff', width: '100%', maxWidth: 430, borderRadius: '20px 20px 0 0', padding: '26px 22px 22px', animation: 'slideUp 0.3s ease-out', boxSizing: 'border-box', position: 'relative', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
        <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: isRed ? 'linear-gradient(90deg,#dc2626,#fca5a5)' : 'linear-gradient(90deg,#059669,#10b98166)' }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: isRed ? '#fef2f2' : '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', border: `1.5px solid ${isRed ? '#fecaca' : '#a7f3d0'}` }}>
            {isRed ? <MdWarning style={{ fontSize: 29, color: '#dc2626' }} /> : <MdCheckCircle style={{ fontSize: 29, color: EMERALD }} />}
          </div>
          <h3 style={{ fontSize: 17.5, fontWeight: 800, color: NAVY, fontFamily: FONT, marginBottom: 7, lineHeight: 1.35 }}>{title}</h3>
          <p style={{ fontSize: 13.5, color: '#64748b', fontFamily: FONT, marginBottom: 22, lineHeight: 1.6 }}>{message}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="loan-btn" onClick={onClose} style={{ flex: 1, padding: '12px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: '1.5px solid #dbe5f0', background: '#fff', color: '#475569', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: FONT, WebkitTapHighlightColor: 'transparent' }}>বাতিল</button>
          <button type="button" className="loan-btn" onClick={onConfirm} disabled={loading} style={{ flex: 1, padding: '12px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: 'none', background: isRed ? 'linear-gradient(135deg,#ef4444,#dc2626)' : 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.75 : 1, fontFamily: FONT, boxShadow: isRed ? '0 6px 16px rgba(220,38,38,0.28)' : '0 6px 16px rgba(5,150,105,0.28)', WebkitTapHighlightColor: 'transparent' }}>
            {loading ? 'প্রসেস হচ্ছে...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

const DetailItem = ({ label, value, icon: Icon }) => (
  <div style={{ background: '#f8fafc', border: '1px solid #eef2f7', borderRadius: 12, padding: '9px 12px', minWidth: 0, boxSizing: 'border-box' }}>
    <p style={{ fontSize: 11, color: '#94a3b8', fontFamily: FONT, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 4, lineHeight: 1.4 }}>
      {Icon && <Icon style={{ fontSize: 12, color: EMERALD }} />} {label}
    </p>
    <p style={{ fontSize: 13.5, fontWeight: 700, color: '#334155', fontFamily: FONT, overflowWrap: 'anywhere', lineHeight: 1.45 }}>{value || '--'}</p>
  </div>
)

const LoanCard = ({ loan, onEdit, onDelete, onComplete, canEdit, canDelete }) => {
  const [expanded, setExpanded] = useState(false)
  const isPending = loan.status === 'pending'
  const isSavings = loan.application_type === 'savings'
  const date = new Date(loan.created_at).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric', timeZone: DHAKA_TIME_ZONE })

  return (
    <div style={{
      background: '#fff', borderRadius: 18, border: '1px solid #e6edf5',
      padding: 16, display: 'flex', flexDirection: 'column', gap: 12,
      boxShadow: '0 2px 12px rgba(10,22,40,0.06)',
      position: 'relative', overflow: 'hidden', minWidth: 0, boxSizing: 'border-box',
    }}>
      <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: isSavings ? 'linear-gradient(90deg,#059669,#10b98166)' : `linear-gradient(90deg,${NAVY},${GOLD}88)` }} />
      <div
        onClick={() => setExpanded(!expanded)}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: 'pointer', gap: 10, minWidth: 0 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
          <div aria-hidden="true" style={{
            width: 44, height: 44, borderRadius: 13, flexShrink: 0,
            background: 'linear-gradient(135deg,#0d1f3c,#123a6e)',
            color: '#6ee7b7', fontSize: 18, fontWeight: 800, fontFamily: FONT,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(13,31,60,0.22)',
          }}>
            {(loan.member_name || '?').charAt(0)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: NAVY, fontFamily: FONT, lineHeight: 1.3, overflowWrap: 'anywhere' }}>
                {loan.member_name}
              </h3>
              {isSavings ? (
                <span style={{ fontSize: 10.5, fontWeight: 700, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', padding: '2px 8px', borderRadius: 999, fontFamily: FONT, whiteSpace: 'nowrap' }}>সঞ্চয় উত্তোলন</span>
              ) : (
                <span style={{ fontSize: 10.5, fontWeight: 700, background: '#eef2f7', border: '1px solid #dbe5f0', color: NAVY, padding: '2px 8px', borderRadius: 999, fontFamily: FONT, whiteSpace: 'nowrap' }}>লোন</span>
              )}
            </div>
            <p style={{ fontSize: 12, color: '#64748b', fontFamily: FONT, marginTop: 2, lineHeight: 1.45 }}>
              সদস্য নং: #{loan.member_number} &nbsp;•&nbsp; <strong style={{ color: EMERALD }}>ভিও - {String(loan.vo_number).padStart(2,'0')}</strong>
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5, flexShrink: 0 }}>
          <div style={{ background: isPending ? '#fef3c7' : '#dcfce7', color: isPending ? '#b45309' : '#166534', padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 700, fontFamily: FONT, whiteSpace: 'nowrap' }}>
            {date}
          </div>
          {expanded ? <MdKeyboardArrowUp style={{ color: '#94a3b8', fontSize: 19 }} /> : <MdKeyboardArrowDown style={{ color: '#94a3b8', fontSize: 19 }} />}
        </div>
      </div>

      <div style={{ background: '#f8fafc', border: '1px solid #eef2f7', borderRadius: 12, padding: '11px 13px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, boxSizing: 'border-box' }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: FONT, lineHeight: 1.4 }}>লোনের পরিমাণ</p>
          <p style={{ fontSize: 16.5, fontWeight: 800, color: NAVY, fontFamily: FONT, marginTop: 2, overflowWrap: 'anywhere' }}>
            <span style={{ color: EMERALD }}>৳</span> {(loan.loan_amount || 0).toLocaleString('bn-BD')}
          </p>
        </div>
        <div style={{ minWidth: 0, textAlign: 'right' }}>
          <p style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: FONT, lineHeight: 1.4 }}>মোবাইল নম্বর</p>
          <p style={{ fontSize: 13.5, fontWeight: 700, color: '#334155', fontFamily: FONT, marginTop: 4, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, overflowWrap: 'anywhere' }}>
            <MdPhone style={{ fontSize: 14, color: EMERALD, flexShrink: 0 }} />
            {loan.phone_number || 'নেই'}
          </p>
        </div>
      </div>

      {expanded && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, animation: 'fadeIn 0.3s ease' }}>
          <div style={{ gridColumn: loan.application_type === 'savings' ? '1 / -1' : 'auto', minWidth: 0 }}>
            <DetailItem label="প্রদানের তারিখ" value={loan.disbursement_date} icon={MdCalendarToday} />
          </div>
          {loan.application_type === 'loan' && (
            <div style={{ gridColumn: 'auto', minWidth: 0 }}>
              <DetailItem label="লোনের উদ্দেশ্য" value={loan.loan_purpose} icon={MdInfo} />
            </div>
          )}
          {loan.notes && <div style={{ gridColumn: '1 / -1', minWidth: 0 }}><DetailItem label="অতিরিক্ত নোট" value={loan.notes} /></div>}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: expanded ? 12 : 2, borderTop: expanded ? '1px solid #f1f5f9' : 'none' }}>
        {isPending && (
          <button
            type="button"
            className="loan-btn"
            onClick={() => onComplete(loan)}
            style={{
              flex: 1, minHeight: 46, boxSizing: 'border-box',
              background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff',
              border: 'none', borderRadius: 12, padding: '10px 14px',
              fontSize: 13.5, fontWeight: 700, fontFamily: FONT, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              boxShadow: '0 6px 16px rgba(5,150,105,0.28)',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <MdCheckCircle style={{ fontSize: 17 }} /> কমপ্লিট করুন
          </button>
        )}
        {canEdit && (
        <button
          type="button"
          className="loan-btn"
          aria-label="এডিট"
          onClick={() => onEdit(loan)}
          style={{ width: 46, height: 46, flexShrink: 0, background: '#f1f5f9', color: NAVY, border: '1px solid #e6edf5', borderRadius: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, WebkitTapHighlightColor: 'transparent' }}
          title="এডিট"
        >
          <MdEdit style={{ fontSize: 18 }} />
        </button>
        )}
        {canDelete && (
        <button
          type="button"
          className="loan-btn"
          aria-label="মুছে ফেলুন"
          onClick={() => onDelete(loan)}
          style={{ width: 46, height: 46, flexShrink: 0, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, WebkitTapHighlightColor: 'transparent' }}
          title="মুছে ফেলুন"
        >
          <MdDelete style={{ fontSize: 18 }} />
        </button>
        )}
      </div>
    </div>
  )
}

const NewLoanPage = () => {
  const navigate = useNavigate()
  const authState = useAuthStore()
  const [activeTab, setActiveTab] = useState('pending')
  const [loans, setLoans] = useState([])
  const [voGroups, setVoGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editLoan, setEditLoan] = useState(null)

  // Confirmation state
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [confirmComplete, setConfirmComplete] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const fetchLoans = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('loan_applications')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setLoans(data || [])
    } catch (err) {
      toast.error('তথ্য লোড করতে ব্যর্থ')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchVOs = useCallback(async () => {
    const { data } = await supabase.from('vo_groups').select('*').order('vo_number')
    setVoGroups((data || []).filter(v => !v.is_disabled))
  }, [])

  useEffect(() => {
    fetchLoans()
    fetchVOs()
  }, [fetchLoans, fetchVOs])

  const pendingLoans = loans.filter(l => l.status === 'pending')
  const completedLoans = loans.filter(l => l.status === 'completed')
  const activeData = activeTab === 'pending' ? pendingLoans : completedLoans

  const handleAddOrUpdate = async (formData) => {
    try {
      if (editLoan) {
        const { error } = await supabase
          .from('loan_applications')
          .update({ ...formData, updated_at: new Date().toISOString() })
          .eq('id', editLoan.id)
        if (error) throw error
        toast.success('আবেদন আপডেট করা হয়েছে')
      } else {
        const { error } = await supabase
          .from('loan_applications')
          .insert([formData])
        if (error) throw error
        toast.success('নতুন আবেদন জমা হয়েছে')
      }
      fetchLoans()
      return true
    } catch (err) {
      console.error('Save error:', err)
      toast.error(`ব্যর্থ হয়েছে: ${err.message || 'Unknown error'}`)
      return false
    }
  }

  const handleDelete = async () => {
    if (!confirmDelete) return
    setActionLoading(true)
    try {
      const { error } = await supabase.from('loan_applications').delete().eq('id', confirmDelete.id)
      if (error) throw error
      toast.success('আবেদনটি মুছে ফেলা হয়েছে')
      setConfirmDelete(null)
      fetchLoans()
    } catch {
      toast.error('মুছে ফেলতে ব্যর্থ')
    } finally {
      setActionLoading(false)
    }
  }

  const handleComplete = async () => {
    if (!confirmComplete) return
    setActionLoading(true)
    try {
      const { error } = await supabase
        .from('loan_applications')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', confirmComplete.id)
      if (error) throw error
      toast.success('আবেদনটি কমপ্লিট হিস্ট্রিতে পাঠানো হয়েছে')
      setConfirmComplete(null)
      fetchLoans()
    } catch {
      toast.error('আপডেট ব্যর্থ')
    } finally {
      setActionLoading(false)
    }
  }

  const tabStyle = (active, activeColor) => ({
    flex: 1, padding: '11px 10px', minHeight: 48, borderRadius: 11, border: 'none', cursor: 'pointer',
    background: active ? '#fff' : 'transparent',
    color: active ? activeColor : '#64748b',
    fontWeight: 700, fontFamily: FONT, fontSize: 14,
    boxShadow: active ? '0 2px 8px rgba(10,22,40,0.08)' : 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    transition: 'background 0.2s ease, color 0.2s ease',
    WebkitTapHighlightColor: 'transparent', boxSizing: 'border-box', minWidth: 0,
  })

  const chipStyle = {
    background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)',
    borderRadius: 14, padding: '9px 16px', textAlign: 'center', minWidth: 80,
    boxSizing: 'border-box',
  }

  return (
    <div className="page-enter" style={{ maxWidth: 900, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      <style>{`
        .loan-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .loan-btn:active:not(:disabled) { transform: scale(0.985); }
      `}</style>

      {/* ── Header banner ── */}
      <div style={{
        position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
        borderRadius: 20, padding: 'clamp(16px,4vw,24px)', marginBottom: 16,
        boxShadow: '0 14px 34px rgba(8,20,38,0.28)',
        boxSizing: 'border-box', minWidth: 0,
      }}>
        <div aria-hidden="true" style={{ position: 'absolute', top: -60, right: -40, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
        <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 220px' }}>
            <button type="button" className="loan-btn" aria-label="ড্যাশবোর্ডে ফিরুন" onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 11, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff', flexShrink: 0, padding: 0, WebkitTapHighlightColor: 'transparent' }}>
              <MdArrowBack style={{ fontSize: 20 }} />
            </button>
            <BrandEmblem size={50} variant="topbar" />
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 'clamp(19px,5vw,23px)', fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.25 }}>লোন আবেদনসমূহ</h1>
              <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>নতুন লোন আবেদন ও হিস্ট্রি</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'stretch' }}>
            <div style={chipStyle}>
              <div style={{ fontSize: 21, fontWeight: 800, color: '#fcd34d', lineHeight: 1.1 }}>{loading ? '...' : pendingLoans.length}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>অপেক্ষমাণ</div>
            </div>
            <div style={chipStyle}>
              <div style={{ fontSize: 21, fontWeight: 800, color: '#6ee7b7', lineHeight: 1.1 }}>{loading ? '...' : completedLoans.length}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>কমপ্লিট</div>
            </div>
            <button
              type="button"
              className="loan-btn"
              onClick={() => { setEditLoan(null); setShowModal(true) }}
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '10px 18px', minHeight: 50, boxSizing: 'border-box',
                background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff',
                border: 'none', borderRadius: 13, fontSize: 14, fontWeight: 700,
                fontFamily: FONT, cursor: 'pointer',
                boxShadow: '0 6px 16px rgba(5,150,105,0.35)',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <MdAdd style={{ fontSize: 19 }} /> নতুন আবেদন
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, background: '#eef2f7', border: '1px solid #e6edf5', padding: 4, borderRadius: 14, boxSizing: 'border-box' }}>
        <button
          type="button"
          className="loan-btn"
          onClick={() => setActiveTab('pending')}
          style={tabStyle(activeTab === 'pending', NAVY)}
        >
          <MdPendingActions style={{ fontSize: 18, flexShrink: 0, color: activeTab === 'pending' ? '#d97706' : undefined }} /> পেন্ডিং ({pendingLoans.length})
        </button>
        <button
          type="button"
          className="loan-btn"
          onClick={() => setActiveTab('completed')}
          style={tabStyle(activeTab === 'completed', EMERALD)}
        >
          <MdHistory style={{ fontSize: 18, flexShrink: 0 }} /> কমপ্লিট হিস্ট্রি
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 190, borderRadius: 18 }} />)}
        </div>
      ) : activeData.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 18, padding: '44px 20px', textAlign: 'center', border: '1px dashed #cbd5e1', boxSizing: 'border-box' }}>
          <div style={{ width: 60, height: 60, borderRadius: 16, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <MdPendingActions style={{ fontSize: 30, color: '#94a3b8' }} />
          </div>
          <h3 style={{ fontSize: 16, color: NAVY, fontFamily: FONT, fontWeight: 700 }}>কোনো আবেদন নেই</h3>
          <p style={{ fontSize: 13, color: '#64748b', fontFamily: FONT, marginTop: 5, lineHeight: 1.55 }}>
            {activeTab === 'pending' ? 'এই মুহূর্তে কোনো অপেক্ষমাণ লোন আবেদন নেই' : 'কোনো কমপ্লিট হওয়া লোনের হিস্ট্রি নেই'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 14 }}>
          {activeData.map(l => (
            <LoanCard
              key={l.id} loan={l}
              onEdit={(data) => { setEditLoan(data); setShowModal(true) }}
              onDelete={setConfirmDelete}
              onComplete={setConfirmComplete}
              canEdit={canEditRow(authState, l)}
              canDelete={canDeleteRow(authState, l)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <LoanFormModal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditLoan(null) }}
        onSubmit={handleAddOrUpdate}
        editData={editLoan}
        voGroups={voGroups}
      />

      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="আবেদন মুছে ফেলুন"
        message={`আপনি কি নিশ্চিত যে "${confirmDelete?.member_name}"-এর লোন আবেদনটি মুছে ফেলতে চান?`}
        confirmText="হ্যাঁ, মুছুন"
        confirmColor="red"
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={!!confirmComplete}
        onClose={() => setConfirmComplete(null)}
        onConfirm={handleComplete}
        title="আবেদন সম্পন্ন করুন"
        message={`"${confirmComplete?.member_name}"-এর লোন আবেদনটি কি কমপ্লিট হিস্ট্রিতে পাঠাতে চান?`}
        confirmText="হ্যাঁ, সম্পন্ন করুন"
        confirmColor="green"
        loading={actionLoading}
      />
    </div>
  )
}

export default NewLoanPage
