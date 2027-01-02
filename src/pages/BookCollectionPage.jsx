import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { DHAKA_TIME_ZONE } from '../lib/date'
import BrandEmblem from '../components/BrandEmblem'
import {
  MdArrowBack, MdBook, MdGroups, MdAdd,
  MdCheckCircle, MdSwapHoriz, MdRefresh, MdClose,
  MdLocalLibrary, MdInventory, MdCancel,
} from 'react-icons/md'

/**
 * Book collection — professional navy/emerald redesign matching
 * Dashboard/Settings. Visual only: queries, filters, add/return/
 * unreturn, status and note updates are unchanged.
 * All spacing is inline style (global reset kills Tailwind spacing);
 * focus styling is scoped under .book- classes.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

const labelStyle = {
  fontSize: 13.5, fontWeight: 600, color: '#334155',
  fontFamily: FONT, display: 'block', marginBottom: 6, lineHeight: 1.4,
}

const BookCollectionPage = () => {
  const navigate = useNavigate()
  const [voGroups, setVoGroups] = useState([])
  const [members, setMembers] = useState([])
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedVO, setSelectedVO] = useState('all')
  const [activeTab, setActiveTab] = useState('with-me') // 'with-me' | 'returned'
  const [selectedStatus, setSelectedStatus] = useState('running') // 'running' | 'cancelled' | 'all'
  const [showAddModal, setShowAddModal] = useState(false)
  const [newBook, setNewBook] = useState({ member_name: '', vo_number: '', membership_status: 'running', note: '' })
  const [addingBook, setAddingBook] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [booksRes, voRes, membersRes] = await Promise.all([
        supabase.from('book_collections').select('*').order('created_at', { ascending: false }),
        supabase.from('vo_groups').select('*').order('vo_number'),
        supabase.from('members').select('id, full_name, vo_number, village, member_number'),
      ])
      if (booksRes.error) throw booksRes.error
      setBooks(booksRes.data || [])
      setVoGroups(voRes.data || [])
      setMembers(membersRes.data || [])
    } catch (err) {
      toast.error('তথ্য লোড করতে ব্যর্থ হয়েছে')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const getVOName = (num) => {
    const vo = voGroups.find(v => v.vo_number === parseInt(num))
    return vo ? (vo.vo_name || `ভিও ${num}`) : `ভিও ${num}`
  }

  const handleAddBook = async () => {
    if (!newBook.member_name.trim()) return toast.error('সদস্যের নাম দিন')
    if (!newBook.vo_number) return toast.error('ভিও নম্বর দিন')
    setAddingBook(true)
    try {
      const { error } = await supabase.from('book_collections').insert([{
        member_name: newBook.member_name.trim(),
        vo_number: parseInt(newBook.vo_number),
        membership_status: newBook.membership_status,
        note: newBook.note,
        return_status: 'with-me',
      }])
      if (error) throw error
      toast.success('বই সফলভাবে যোগ করা হয়েছে!')
      setNewBook({ member_name: '', vo_number: '', membership_status: 'running', note: '' })
      setShowAddModal(false)
      fetchData()
    } catch (err) {
      toast.error('যোগ করতে ব্যর্থ হয়েছে')
      console.error(err)
    } finally {
      setAddingBook(false)
    }
  }

  const handleReturnBook = async (bookId) => {
    try {
      const { error } = await supabase
        .from('book_collections')
        .update({ return_status: 'returned', returned_at: new Date().toISOString() })
        .eq('id', bookId)
      if (error) throw error
      toast.success('বই ফেরত দেওয়া হয়েছে!')
      fetchData()
    } catch (err) {
      toast.error('আপডেট করতে ব্যর্থ হয়েছে')
      console.error(err)
    }
  }

  const handleUnreturnBook = async (bookId) => {
    try {
      const { error } = await supabase
        .from('book_collections')
        .update({ return_status: 'with-me', returned_at: null })
        .eq('id', bookId)
      if (error) throw error
      toast.success('আমার কাছে আছে তালিকায় ফিরিয়ে আনা হয়েছে!')
      fetchData()
    } catch {
      toast.error('আপডেট করতে ব্যর্থ হয়েছে')
    }
  }

  const handleStatusChange = async (bookId, status) => {
    try {
      const { error } = await supabase
        .from('book_collections')
        .update({ membership_status: status })
        .eq('id', bookId)
      if (error) throw error
      toast.success('সদস্যপদ আপডেট হয়েছে')
      fetchData()
    } catch {
      toast.error('আপডেট করতে ব্যর্থ হয়েছে')
    }
  }

  const handleUpdateNote = async (bookId, note) => {
    try {
      const { error } = await supabase.from('book_collections').update({ note }).eq('id', bookId)
      if (error) throw error
      setBooks(prev => prev.map(b => b.id === bookId ? { ...b, note } : b))
      toast.success('নোট সেভ হয়েছে')
    } catch {
      toast.error('নোট সেভ করতে ব্যর্থ')
    }
  }

  const baseFiltered = books.filter(b => selectedStatus === 'all' || b.membership_status === selectedStatus)

  const filtered = baseFiltered.filter(b => {
    const voMatch = selectedVO === 'all' || String(b.vo_number) === selectedVO
    const tabMatch = b.return_status === activeTab
    return voMatch && tabMatch
  })

  const withMeCount = baseFiltered.filter(b => b.return_status === 'with-me').length
  const returnedCount = baseFiltered.filter(b => b.return_status === 'returned').length

  // Group by VO
  const grouped = filtered.reduce((acc, b) => {
    const key = b.vo_number
    if (!acc[key]) acc[key] = []
    acc[key].push(b)
    return acc
  }, {})

  const chipStyle = {
    background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)',
    borderRadius: 14, padding: '9px 16px', textAlign: 'center', minWidth: 78,
    boxSizing: 'border-box',
  }

  const tabPillStyle = (active) => ({
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '10px 16px', minHeight: 46, boxSizing: 'border-box',
    borderRadius: 999, fontSize: 13.5, fontWeight: 700, cursor: 'pointer',
    border: `1px solid ${active ? NAVY : '#dbe5f0'}`,
    background: active ? 'linear-gradient(135deg,#123a6e,#0d1f3c)' : '#fff',
    color: active ? '#fff' : '#64748b',
    boxShadow: active ? '0 6px 14px rgba(13,31,60,0.26)' : '0 2px 8px rgba(10,22,40,0.05)',
    transition: 'background 0.2s ease, color 0.2s ease',
    fontFamily: FONT, WebkitTapHighlightColor: 'transparent',
  })

  const statusSegStyle = (active, activeColor) => ({
    padding: '8px 14px', minHeight: 38, boxSizing: 'border-box',
    borderRadius: 999, border: 'none', fontSize: 12.5, fontWeight: 700,
    fontFamily: FONT, cursor: 'pointer',
    background: active ? '#fff' : 'transparent',
    color: active ? activeColor : '#64748b',
    boxShadow: active ? '0 2px 8px rgba(10,22,40,0.08)' : 'none',
    transition: 'background 0.2s ease, color 0.2s ease',
    WebkitTapHighlightColor: 'transparent',
  })

  const voChipStyle = (active) => ({
    padding: '8px 14px', minHeight: 38, boxSizing: 'border-box',
    borderRadius: 999, fontSize: 12.5, fontWeight: 700, cursor: 'pointer',
    border: `1px solid ${active ? EMERALD : '#dbe5f0'}`,
    background: active ? 'linear-gradient(135deg,#10b981,#059669)' : '#fff',
    color: active ? '#fff' : '#64748b',
    boxShadow: active ? '0 4px 12px rgba(5,150,105,0.28)' : 'none',
    transition: 'background 0.2s ease, color 0.2s ease',
    fontFamily: FONT, WebkitTapHighlightColor: 'transparent',
  })

  return (
    <>
      <style>{`
        .book-input {
          width: 100%; height: 50px; box-sizing: border-box;
          padding: 0 14px; border-radius: 12px;
          border: 1.5px solid #dbe5f0; background: #f8fafc;
          font-size: 14.5px; font-family: 'Hind Siliguri', sans-serif;
          color: #0d1f3c; outline: none;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .book-input::placeholder { color: #94a3b8; }
        .book-input:focus {
          border-color: #059669; background: #fff;
          box-shadow: 0 0 0 3px rgba(5,150,105,0.14);
        }
        .book-input:disabled { opacity: 0.6; cursor: not-allowed; }
        .book-note-input:focus {
          border-color: #059669 !important;
          box-shadow: 0 0 0 3px rgba(5,150,105,0.12);
          background: #fff !important;
        }
        .book-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .book-btn:active:not(:disabled) { transform: scale(0.985); }
        .book-row { animation: slideUp 0.35s ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .book-row, .book-rise { animation: none !important; }
        }
      `}</style>

      <div className="page-enter" style={{ maxWidth: 900, margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        {/* ── Header banner ── */}
        <div className="book-rise" style={{
          position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
          borderRadius: 20, padding: 'clamp(16px,4vw,24px)', marginBottom: 16,
          boxShadow: '0 14px 34px rgba(8,20,38,0.28)',
          boxSizing: 'border-box', minWidth: 0,
          animation: 'slideUp 0.4s ease-out both',
        }}>
          <div aria-hidden="true" style={{ position: 'absolute', top: -60, right: -40, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 220px' }}>
              <button type="button" className="book-btn" aria-label="ড্যাশবোর্ডে ফিরুন" onClick={() => navigate('/dashboard')}
                style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 11, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff', flexShrink: 0, padding: 0, WebkitTapHighlightColor: 'transparent' }}>
                <MdArrowBack style={{ fontSize: 20 }} />
              </button>
              <BrandEmblem size={50} variant="topbar" />
              <div style={{ minWidth: 0 }}>
                <h1 style={{ fontSize: 'clamp(19px,5vw,23px)', fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.25 }}>বই সংগ্রহ</h1>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.72)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>
                  মোট {books.length} টি বই • {withMeCount} আমার কাছে • {returnedCount} ফেরত
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'stretch' }}>
              <div style={chipStyle}>
                <div style={{ fontSize: 21, fontWeight: 800, color: '#fff', lineHeight: 1.1 }}>{loading ? '...' : withMeCount}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>আমার কাছে</div>
              </div>
              <div style={chipStyle}>
                <div style={{ fontSize: 21, fontWeight: 800, color: '#6ee7b7', lineHeight: 1.1 }}>{loading ? '...' : returnedCount}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', fontFamily: FONT, marginTop: 2 }}>ফেরত</div>
              </div>
              <button type="button" className="book-btn" onClick={() => setShowAddModal(true)}
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  padding: '10px 18px', minHeight: 50, boxSizing: 'border-box',
                  background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff',
                  border: 'none', borderRadius: 13, fontSize: 14, fontWeight: 700,
                  fontFamily: FONT, cursor: 'pointer',
                  boxShadow: '0 6px 16px rgba(5,150,105,0.35)',
                  WebkitTapHighlightColor: 'transparent',
                }}>
                <MdAdd style={{ fontSize: 19 }} />
                বই যোগ
              </button>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16, animation: 'slideUp 0.4s ease-out 0.08s both' }} className="book-rise">
          <div style={{ background: '#fff', borderRadius: 18, border: '1px solid #e6edf5', padding: '16px', boxShadow: '0 2px 12px rgba(10,22,40,0.06)', position: 'relative', overflow: 'hidden', minWidth: 0, boxSizing: 'border-box' }}>
            <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg,${NAVY},${GOLD}88)` }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ width: 40, height: 40, borderRadius: 12, background: '#eef2f7', border: '1px solid #dbe5f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MdLocalLibrary style={{ color: NAVY, fontSize: 21 }} />
              </span>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b', fontFamily: FONT, lineHeight: 1.4 }}>আমার কাছে আছে</span>
            </div>
            <p style={{ fontSize: 32, fontWeight: 800, color: NAVY, lineHeight: 1.1, textAlign: 'right' }}>{loading ? '...' : withMeCount}</p>
          </div>
          <div style={{ background: '#fff', borderRadius: 18, border: '1px solid #e6edf5', padding: '16px', boxShadow: '0 2px 12px rgba(10,22,40,0.06)', position: 'relative', overflow: 'hidden', minWidth: 0, boxSizing: 'border-box' }}>
            <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg,#059669,#10b98166)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ width: 40, height: 40, borderRadius: 12, background: '#ecfdf5', border: '1px solid #d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MdInventory style={{ color: EMERALD, fontSize: 21 }} />
              </span>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b', fontFamily: FONT, lineHeight: 1.4 }}>ফেরত দিয়েছি</span>
            </div>
            <p style={{ fontSize: 32, fontWeight: 800, color: EMERALD, lineHeight: 1.1, textAlign: 'right' }}>{loading ? '...' : returnedCount}</p>
          </div>
        </div>

        {/* Tab + status filter */}
        <div className="book-rise" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12, animation: 'slideUp 0.4s ease-out 0.14s both' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="book-btn" style={tabPillStyle(activeTab === 'with-me')} onClick={() => setActiveTab('with-me')}>
              <MdLocalLibrary style={{ fontSize: 17 }} />
              আমার কাছে আছে ({withMeCount})
            </button>
            <button type="button" className="book-btn" style={tabPillStyle(activeTab === 'returned')} onClick={() => setActiveTab('returned')}>
              <MdCheckCircle style={{ fontSize: 17, color: activeTab === 'returned' ? '#6ee7b7' : EMERALD }} />
              ফেরত দিয়েছি ({returnedCount})
            </button>
          </div>

          <div style={{ display: 'flex', gap: 4, background: '#eef2f7', border: '1px solid #e6edf5', padding: 4, borderRadius: 999, boxSizing: 'border-box' }}>
            <button
              type="button"
              className="book-btn"
              onClick={() => setSelectedStatus('running')}
              style={statusSegStyle(selectedStatus === 'running', EMERALD)}>
              রানিং
            </button>
            <button
              type="button"
              className="book-btn"
              onClick={() => setSelectedStatus('cancelled')}
              style={statusSegStyle(selectedStatus === 'cancelled', '#dc2626')}>
              বাতিল
            </button>
            <button
              type="button"
              className="book-btn"
              onClick={() => setSelectedStatus('all')}
              style={statusSegStyle(selectedStatus === 'all', NAVY)}>
              সব
            </button>
          </div>
        </div>

        {/* VO filter */}
        <div className="book-rise" style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 16, animation: 'slideUp 0.4s ease-out 0.2s both' }}>
          <button
            type="button"
            className="book-btn"
            onClick={() => setSelectedVO('all')}
            style={voChipStyle(selectedVO === 'all')}>
            সব ভিও
          </button>
          {[...new Set(books.map(b => b.vo_number))].sort((a, b) => a - b).map(voNum => (
            <button key={voNum}
              type="button"
              className="book-btn"
              onClick={() => setSelectedVO(String(voNum))}
              style={voChipStyle(selectedVO === String(voNum))}>
              {getVOName(voNum)}
            </button>
          ))}
        </div>

        {/* Book list */}
        {loading ? (
          <div style={{ background: '#fff', border: '1px solid #e6edf5', borderRadius: 18, textAlign: 'center', padding: '44px 20px', color: '#94a3b8', fontFamily: FONT, boxSizing: 'border-box' }}>
            <MdRefresh style={{ fontSize: 38, color: EMERALD, animation: 'spin 1s linear infinite', marginBottom: 10 }} />
            <p style={{ fontSize: 13.5 }}>লোড হচ্ছে...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: '#fff', border: '1px dashed #cbd5e1', borderRadius: 18, textAlign: 'center', padding: '44px 20px', boxSizing: 'border-box' }}>
            <div style={{ width: 60, height: 60, borderRadius: 16, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <MdBook style={{ fontSize: 30, color: '#94a3b8' }} />
            </div>
            <p style={{ color: '#64748b', fontFamily: FONT, fontSize: 14, lineHeight: 1.55 }}>
              {activeTab === 'with-me' ? 'কোনো বই এখন আমার কাছে নেই' : 'কোনো ফেরত দেওয়া বই নেই'}
            </p>
            {activeTab === 'with-me' && (
              <button type="button" className="book-btn" onClick={() => setShowAddModal(true)}
                style={{ marginTop: 16, padding: '12px 24px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 14, fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 6, boxShadow: '0 6px 16px rgba(5,150,105,0.28)', WebkitTapHighlightColor: 'transparent' }}>
                <MdAdd style={{ fontSize: 18 }} /> বই যোগ করুন
              </button>
            )}
          </div>
        ) : (
          Object.entries(grouped).map(([voNum, vBooks]) => (
            <section key={voNum} style={{ background: '#fff', borderRadius: 18, border: '1px solid #e6edf5', marginBottom: 16, overflow: 'hidden', boxShadow: '0 2px 12px rgba(10,22,40,0.05)', boxSizing: 'border-box' }}>
              <div style={{ background: '#f8fafc', borderBottom: '1px solid #eef2f7', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#0d1f3c,#123a6e)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 10px rgba(13,31,60,0.22)' }}>
                    <MdGroups style={{ color: '#6ee7b7', fontSize: 19 }} />
                  </span>
                  <span style={{ fontWeight: 800, color: NAVY, fontFamily: FONT, fontSize: 14.5, overflowWrap: 'anywhere' }}>
                    {getVOName(voNum)}
                  </span>
                </div>
                <span style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', borderRadius: 999, padding: '3px 11px', fontSize: 11.5, fontWeight: 700, fontFamily: FONT, whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {vBooks.length} টি
                </span>
              </div>
              <div style={{ padding: '12px 14px 4px', boxSizing: 'border-box' }}>
                {vBooks.map((book, idx) => (
                  <div key={book.id} className="book-row" style={{ background: '#fff', border: '1px solid #eef2f7', borderRadius: 14, marginBottom: 10, animationDelay: `${idx * 0.05}s`, boxSizing: 'border-box' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 14px', flexWrap: 'wrap', boxSizing: 'border-box' }}>
                      <div style={{ width: 42, height: 42, borderRadius: 12, background: activeTab === 'with-me' ? '#eef2f7' : '#ecfdf5', border: `1px solid ${activeTab === 'with-me' ? '#dbe5f0' : '#d1fae5'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <MdBook style={{ color: activeTab === 'with-me' ? NAVY : EMERALD, fontSize: 22 }} />
                      </div>
                      <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                        <p style={{ fontWeight: 700, color: NAVY, fontSize: 14.5, fontFamily: FONT, lineHeight: 1.35, overflowWrap: 'anywhere' }}>
                          {book.member_name}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                          {/* Membership status toggle */}
                          <select
                            aria-label="সদস্যপদ অবস্থা"
                            value={book.membership_status}
                            onChange={e => handleStatusChange(book.id, e.target.value)}
                            onClick={e => e.stopPropagation()}
                            style={{ fontSize: 11.5, fontWeight: 700, padding: '5px 8px', minHeight: 32, boxSizing: 'border-box', borderRadius: 9, border: '1px solid', cursor: 'pointer', fontFamily: FONT, outline: 'none', background: book.membership_status === 'running' ? '#ecfdf5' : '#fef2f2', color: book.membership_status === 'running' ? '#047857' : '#dc2626', borderColor: book.membership_status === 'running' ? '#a7f3d0' : '#fecaca' }}>
                            <option value="running">রানিং</option>
                            <option value="cancelled">বাতিল</option>
                          </select>
                          <input
                            type="text"
                            className="book-note-input"
                            aria-label="কারণ বা নোট"
                            placeholder="কারণ/নোট..."
                            defaultValue={book.note || ''}
                            onBlur={(e) => { if(e.target.value !== (book.note || '')) handleUpdateNote(book.id, e.target.value) }}
                            style={{ flex: '1 1 90px', minWidth: 80, fontSize: 12, padding: '6px 9px', minHeight: 32, boxSizing: 'border-box', borderRadius: 9, border: '1px dashed #cbd5e1', background: '#f8fafc', color: '#475569', fontFamily: FONT, outline: 'none', transition: 'border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease' }}
                          />
                          {book.returned_at && (
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#047857', background: '#ecfdf5', border: '1px solid #d1fae5', borderRadius: 999, padding: '3px 9px', fontFamily: FONT, whiteSpace: 'nowrap' }}>
                              {new Date(book.returned_at).toLocaleDateString('bn-BD', { month: 'short', day: 'numeric', timeZone: DHAKA_TIME_ZONE })}
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Return / Unreturn button */}
                      {activeTab === 'with-me' ? (
                        <button
                          type="button"
                          className="book-btn"
                          onClick={() => handleReturnBook(book.id)}
                          style={{ background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: 11, padding: '10px 14px', minHeight: 44, boxSizing: 'border-box', color: '#fff', cursor: 'pointer', fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, fontFamily: FONT, flexShrink: 0, boxShadow: '0 4px 12px rgba(5,150,105,0.26)', WebkitTapHighlightColor: 'transparent' }}>
                          <MdSwapHoriz style={{ fontSize: 17 }} />
                          ফেরত দিয়েছি
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="book-btn"
                          onClick={() => handleUnreturnBook(book.id)}
                          style={{ background: '#f1f5f9', border: '1px solid #dbe5f0', borderRadius: 11, padding: '10px 14px', minHeight: 44, boxSizing: 'border-box', color: '#475569', cursor: 'pointer', fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, fontFamily: FONT, flexShrink: 0, WebkitTapHighlightColor: 'transparent' }}>
                          <MdSwapHoriz style={{ fontSize: 17 }} />
                          ফিরিয়ে আনো
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Add Book Modal */}
      {showAddModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(10,22,40,0.62)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', animation: 'fadeIn 0.2s ease-out', boxSizing: 'border-box' }}
          onClick={() => setShowAddModal(false)}
        >
          <div
            style={{ background: '#fff', borderRadius: '20px 20px 0 0', width: '100%', maxWidth: 520, maxHeight: '94dvh', overflowY: 'auto', animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)', boxShadow: '0 24px 48px rgba(10,22,40,0.32)', boxSizing: 'border-box', minWidth: 0 }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div style={{
              position: 'relative', overflow: 'hidden',
              background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
              padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
            }}>
              <div aria-hidden="true" style={{ position: 'absolute', top: -50, right: -30, width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)', pointerEvents: 'none' }} />
              <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <MdBook style={{ fontSize: 21, color: '#6ee7b7' }} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <h2 style={{ fontSize: 17.5, fontWeight: 800, color: '#fff', fontFamily: FONT, lineHeight: 1.3 }}>নতুন বই যোগ করুন</h2>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', fontFamily: FONT, marginTop: 1 }}>সদস্যের বই সংগ্রহে যোগ হবে</p>
                </div>
              </div>
              <button type="button" className="book-btn" aria-label="বন্ধ করুন" onClick={() => setShowAddModal(false)} style={{ position: 'relative', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '50%', width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff', flexShrink: 0, padding: 0, WebkitTapHighlightColor: 'transparent' }}>
                <MdClose style={{ fontSize: 20 }} />
              </button>
            </div>

            <div style={{ padding: '20px', boxSizing: 'border-box' }}>
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>
                  ভিও নম্বর *
                </label>
                <select
                  className="book-input"
                  value={newBook.vo_number}
                  onChange={e => setNewBook(b => ({ ...b, vo_number: e.target.value, member_name: '' }))}
                >
                  <option value="">ভিও সিলেক্ট করুন</option>
                  {voGroups.map(v => (
                    <option key={v.id} value={v.vo_number}>VO-{v.vo_number} {v.vo_name ? `(${v.vo_name})` : ''}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>
                  সদস্যের নাম ও ঠিকানা *
                </label>
                <select
                  className="book-input"
                  value={newBook.member_name}
                  onChange={e => setNewBook(b => ({ ...b, member_name: e.target.value }))}
                  disabled={!newBook.vo_number}
                >
                  <option value="">{newBook.vo_number ? 'সদস্য সিলেক্ট করুন' : 'আগে ভিও সিলেক্ট করুন'}</option>
                  {members
                    .filter(m => String(m.vo_number) === String(newBook.vo_number))
                    .map(m => (
                      <option key={m.id} value={m.full_name}>
                        {m.full_name} {m.village ? `- ${m.village}` : ''} {m.member_number ? `(#${m.member_number})` : ''}
                      </option>
                    ))
                  }
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>
                  নোট / কারণ (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  className="book-input"
                  placeholder="কেন সংগ্রহ করা হলো?"
                  value={newBook.note}
                  onChange={e => setNewBook(b => ({ ...b, note: e.target.value }))}
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>
                  সদস্যপদ অবস্থা
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[{ v: 'running', l: 'রানিং', Icon: MdCheckCircle }, { v: 'cancelled', l: 'বাতিল', Icon: MdCancel }].map(({ v, l, Icon }) => (
                    <button
                      key={v}
                      type="button"
                      className="book-btn"
                      onClick={() => setNewBook(b => ({ ...b, membership_status: v }))}
                      style={{ flex: 1, padding: '11px 10px', minHeight: 50, boxSizing: 'border-box', borderRadius: 12, border: '1.5px solid', cursor: 'pointer', fontWeight: 700, fontSize: 13.5, fontFamily: FONT, transition: 'background 0.2s ease, color 0.2s ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: newBook.membership_status === v ? (v === 'running' ? '#ecfdf5' : '#fef2f2') : '#fff', color: newBook.membership_status === v ? (v === 'running' ? '#047857' : '#dc2626') : '#64748b', borderColor: newBook.membership_status === v ? (v === 'running' ? '#a7f3d0' : '#fecaca') : '#dbe5f0', WebkitTapHighlightColor: 'transparent' }}>
                      <Icon style={{ fontSize: 17 }} />
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="book-btn"
                onClick={handleAddBook}
                disabled={addingBook}
                style={{ width: '100%', padding: '13px', minHeight: 52, boxSizing: 'border-box', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', fontWeight: 800, cursor: addingBook ? 'not-allowed' : 'pointer', fontSize: 15, fontFamily: FONT, opacity: addingBook ? 0.7 : 1, boxShadow: '0 6px 16px rgba(5,150,105,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, WebkitTapHighlightColor: 'transparent' }}>
                <MdCheckCircle style={{ fontSize: 20 }} />
                {addingBook ? 'সংরক্ষণ হচ্ছে...' : 'বই যোগ করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default BookCollectionPage
