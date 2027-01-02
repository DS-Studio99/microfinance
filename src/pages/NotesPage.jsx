import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  MdArrowBack, MdAdd, MdEditNote, MdDelete,
  MdCheck, MdClose, MdPushPin, MdColorLens, MdEdit, MdCalendarToday
} from 'react-icons/md'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import BrandEmblem from '../components/BrandEmblem'
import { useAuthStore, canEditRow, canDeleteRow } from '../store/authStore'
import { DHAKA_TIME_ZONE } from '../lib/date'

/**
 * Notes — professional navy/emerald redesign. Visual layer only: fetch,
 * localStorage fallback, CRUD, permission gates and the delete-confirm
 * flow are unchanged.
 *
 * Spacing is inline style throughout: the unlayered global reset in
 * index.css (`* { margin:0; padding:0 }`) silently kills Tailwind
 * padding/margin utilities.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const EMERALD = '#059669'
const GOLD = '#d9c07a'

/* Note colour options — muted professional tints (stored value = bg).
   Legacy stored colours (indigo/purple/orange) map onto the nearest
   new accent so old notes render in the new palette too. */
const COLORS = [
  { bg: '#fef3c7', accent: '#d97706' }, // amber
  { bg: '#dcfce7', accent: EMERALD }, // emerald
  { bg: '#e8eef6', accent: NAVY }, // navy tint
  { bg: '#fee2e2', accent: '#dc2626' }, // rose
  { bg: '#ccfbf1', accent: '#0f766e' }, // teal
  { bg: '#f1f5f9', accent: '#64748b' }, // slate
]
const LEGACY_COLORS = {
  '#e0e7ff': COLORS[2],
  '#f3e8ff': COLORS[5],
  '#ffedd5': COLORS[0],
}
const colorFor = (bg) =>
  COLORS.find(c => c.bg === bg) || LEGACY_COLORS[bg] || COLORS[0]

const NotesPage = () => {
  const navigate = useNavigate()
  const authState = useAuthStore()
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingNote, setEditingNote] = useState(null) // null = not editing, {} = new note, {...} = existing
  const [deleteNoteData, setDeleteNoteData] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Fetch notes
  const fetchNotes = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false })

      // Check if DB fetch was successful
      if (error) {
        console.log('Notes table might not exist, falling back to localStorage')
        const local = localStorage.getItem('brac_notes')
        setNotes(local ? JSON.parse(local) : [])
      } else {
        // If DB has no notes but we have some locally, it means they failed to upload earlier.
        // Let's bring them over so they aren't lost.
        if ((!data || data.length === 0) && localStorage.getItem('brac_notes')) {
           const local = JSON.parse(localStorage.getItem('brac_notes'))
           if (local.length > 0) {
             setNotes(local)
             // Try to push them to DB in background
             supabase.from('notes').insert(local.map(n => {
                const { id, ...rest } = n // remove local ID to let DB generate UUID
                return rest
             })).then(() => localStorage.removeItem('brac_notes'))
             return
           }
        }
        setNotes(data || [])
      }
    } catch (err) {
      console.error(err)
      const local = localStorage.getItem('brac_notes')
      setNotes(local ? JSON.parse(local) : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchNotes() }, [])

  // Save note
  const saveNote = async () => {
    if (!editingNote || !editingNote.title) return

    const isNew = !editingNote.id
    const { id, created_at, updated_at, ...restNote } = editingNote
    const noteData = {
      ...restNote,
      color: editingNote.color || COLORS[0].bg
    }

    try {
      if (isNew) {
        const { data, error } = await supabase.from('notes').insert([noteData]).select()
        if (error) throw error
        if (data) setNotes([data[0], ...notes])
      } else {
        const { data, error } = await supabase.from('notes').update(noteData).eq('id', editingNote.id).select()
        if (error) throw error
        if (data) setNotes(notes.map(n => n.id === editingNote.id ? data[0] : n))
      }
    } catch (err) {
      console.error('Save failed, using local storage', err)
      // Fallback
      let newNotes
      if (isNew) {
        const localNote = { ...noteData, id: Date.now().toString(), created_at: new Date().toISOString() }
        newNotes = [localNote, ...notes]
      } else {
        newNotes = notes.map(n => n.id === editingNote.id ? noteData : n)
      }
      setNotes(newNotes)
      localStorage.setItem('brac_notes', JSON.stringify(newNotes))
    }

    setEditingNote(null)
  }

  // Delete note
  const handleDeleteConfirm = async () => {
    if (!deleteNoteData) return
    setDeleteLoading(true)
    const id = deleteNoteData.id
    try {
      const { error } = await supabase.from('notes').delete().eq('id', id)
      if (error) throw error
      setNotes(notes.filter(n => n.id !== id))
    } catch (err) {
      console.error('Delete failed', err)
      const newNotes = notes.filter(n => n.id !== id)
      setNotes(newNotes)
      localStorage.setItem('brac_notes', JSON.stringify(newNotes))
    } finally {
      setDeleteLoading(false)
      setDeleteNoteData(null)
    }
  }

  const fieldStyle = {
    width: '100%', boxSizing: 'border-box',
    background: '#f8fafc', border: '1.5px solid #dbe5f0', borderRadius: 12,
    padding: '12px 14px', minHeight: 48,
    fontSize: 15, fontFamily: FONT, color: '#1e293b', outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
  }
  const labelStyle = {
    display: 'block', fontSize: 13, fontWeight: 700, color: NAVY,
    fontFamily: FONT, marginBottom: 7,
  }

  return (
    <>
      <style>{`
        .notes-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }
        @media (min-width: 640px) { .notes-grid { grid-template-columns: 1fr 1fr; } }
        @media (min-width: 1024px) { .notes-grid { grid-template-columns: 1fr 1fr 1fr; } }
        .notes-field:focus {
          border-color: #10b981 !important;
          background: #fff !important;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.15);
        }
        .notes-field::placeholder { color: #94a3b8; }
        .notes-card { transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s; }
        .notes-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(13,31,60,0.12);
        }
        .notes-btn:focus-visible, .notes-swatch:focus-visible {
          outline: 2px solid #10b981; outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .notes-rise { animation: none !important; }
          .notes-card { transition: none; }
          .notes-card:hover { transform: none; }
        }
      `}</style>

      <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto', paddingBottom: 48, boxSizing: 'border-box', minWidth: 0 }}>
        {/* ── Header banner ── */}
        <div className="notes-rise" style={{
          position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 55%,#0a2e2a 130%)',
          borderRadius: 20, padding: 'clamp(16px,4vw,24px)',
          marginBottom: 18,
          boxShadow: '0 14px 34px rgba(8,20,38,0.28)',
          boxSizing: 'border-box', minWidth: 0,
          animation: 'slideUp 0.4s ease-out both',
        }}>
          <div aria-hidden="true" style={{
            position: 'absolute', left: 0, right: 0, bottom: 0, height: 2,
            background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          }} />
          <div aria-hidden="true" style={{
            position: 'absolute', top: -70, right: -50, width: 200, height: 200, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)',
            pointerEvents: 'none',
          }} />
          <div style={{
            position: 'relative', display: 'flex', alignItems: 'center', gap: 14,
            flexWrap: 'wrap', minWidth: 0,
          }}>
            <button
              type="button"
              className="notes-btn"
              onClick={() => navigate('/dashboard')}
              aria-label="ড্যাশবোর্ডে ফিরে যান"
              style={{
                width: 42, height: 42, borderRadius: 12, flexShrink: 0, padding: 0,
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <MdArrowBack style={{ fontSize: 21, color: '#e2e8f0' }} />
            </button>
            <BrandEmblem size={54} variant="topbar" />
            <div style={{ flex: '1 1 160px', minWidth: 0 }}>
              <h1 style={{
                fontSize: 'clamp(20px,5vw,24px)', fontWeight: 800, color: '#f8fafc',
                fontFamily: FONT, lineHeight: 1.25,
                display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap',
              }}>
                জরুরী নোট
                <MdEditNote style={{ fontSize: 21, color: '#f5d08a', flexShrink: 0 }} />
                {!loading && (
                  <span style={{
                    fontSize: 11.5, fontWeight: 700, color: '#6ee7b7',
                    background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(110,231,183,0.35)',
                    borderRadius: 999, padding: '2px 10px', lineHeight: 1.6,
                  }}>
                    মোট {notes.length}টি
                  </span>
                )}
              </h1>
              <p style={{ fontSize: 13, color: 'rgba(203,225,219,0.85)', fontFamily: FONT, marginTop: 3, lineHeight: 1.55 }}>
                আপনার প্রয়োজনীয় সকল তথ্য এখানে লিখে রাখুন
              </p>
            </div>
            <button
              type="button"
              className="notes-btn"
              onClick={() => setEditingNote({ title: '', content: '', color: COLORS[0].bg })}
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                minHeight: 48, padding: '12px 20px', borderRadius: 13, border: 'none',
                background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff',
                fontSize: 14.5, fontWeight: 700, fontFamily: FONT, cursor: 'pointer',
                boxShadow: '0 8px 20px rgba(5,150,105,0.35)', flexShrink: 0,
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <MdAdd style={{ fontSize: 20 }} />
              নতুন নোট
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="notes-grid">
            {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 180, borderRadius: 18 }} />)}
          </div>
        )}

        {/* Empty state */}
        {!loading && notes.length === 0 && !editingNote && (
          <div style={{
            background: '#fff', border: '1px solid #e6edf5', borderRadius: 20,
            boxShadow: '0 2px 12px rgba(13,31,60,0.05)',
            textAlign: 'center', padding: 'clamp(36px,8vw,56px) 20px', boxSizing: 'border-box',
          }}>
            <div style={{
              width: 76, height: 76, borderRadius: 22, margin: '0 auto 16px',
              background: 'linear-gradient(135deg,#0d1f3c,#123a6e)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 10px 24px rgba(13,31,60,0.28)',
            }}>
              <MdEditNote style={{ fontSize: 38, color: '#6ee7b7' }} />
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 800, color: NAVY, fontFamily: FONT }}>কোনো নোট নেই</h3>
            <p style={{ fontSize: 13.5, color: '#64748b', fontFamily: FONT, marginTop: 6, lineHeight: 1.6 }}>
              নতুন নোট যোগ করতে উপরের বাটনে ক্লিক করুন
            </p>
          </div>
        )}

        {/* Notes Grid */}
        {!loading && notes.length > 0 && (
          <div className="notes-grid">
            {notes.map((note, i) => {
              const c = colorFor(note.color)
              return (
                <div
                  key={note.id}
                  className="notes-card notes-rise"
                  style={{
                    background: '#fff', borderRadius: 18, position: 'relative',
                    overflow: 'hidden', boxSizing: 'border-box', minWidth: 0,
                    border: '1px solid #e6edf5',
                    boxShadow: '0 2px 12px rgba(13,31,60,0.06)',
                    padding: '18px 18px 14px',
                    display: 'flex', flexDirection: 'column',
                    animation: `slideUp 0.45s ease-out ${Math.min(i, 8) * 0.05}s both`,
                  }}
                >
                  <div aria-hidden="true" style={{
                    position: 'absolute', top: 0, left: 0, right: 0, height: 3,
                    background: `linear-gradient(90deg, ${c.accent}, ${c.accent}55)`,
                  }} />
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11, minWidth: 0 }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: 11, flexShrink: 0,
                      background: c.bg, border: `1px solid ${c.accent}33`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <MdPushPin style={{ color: c.accent, fontSize: 19 }} />
                    </div>
                    <h3 style={{
                      flex: 1, minWidth: 0, fontSize: 16.5, fontWeight: 800, color: NAVY,
                      fontFamily: FONT, lineHeight: 1.4, overflowWrap: 'anywhere', paddingTop: 5,
                    }}>
                      {note.title}
                    </h3>
                  </div>

                  {note.content && (
                    <p style={{
                      fontSize: 14, color: '#475569', fontFamily: FONT, lineHeight: 1.7,
                      whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
                      marginTop: 12, marginBottom: 14,
                    }}>
                      {note.content}
                    </p>
                  )}

                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    gap: 8, flexWrap: 'wrap', marginTop: 'auto',
                    borderTop: '1px solid #eef2f7', paddingTop: 12,
                  }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      fontSize: 11.5, fontWeight: 700, color: '#64748b', fontFamily: FONT,
                      background: '#f1f5f9', border: '1px solid #e2e8f0',
                      borderRadius: 999, padding: '3px 10px', lineHeight: 1.6, whiteSpace: 'nowrap',
                    }}>
                      <MdCalendarToday style={{ fontSize: 13, color: c.accent }} />
                      {new Date(note.created_at).toLocaleDateString('bn-BD', { timeZone: DHAKA_TIME_ZONE })}
                    </span>
                    <div style={{ display: 'flex', gap: 7 }}>
                      {canEditRow(authState, note) && (
                        <button
                          type="button"
                          className="notes-btn"
                          onClick={() => setEditingNote(note)}
                          aria-label="নোট সম্পাদনা করুন"
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            minHeight: 38, padding: '8px 13px', borderRadius: 10,
                            background: '#fff', color: NAVY,
                            border: '1.5px solid #cbd5e1',
                            fontSize: 12.5, fontWeight: 700, fontFamily: FONT, cursor: 'pointer',
                            WebkitTapHighlightColor: 'transparent',
                          }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = EMERALD; e.currentTarget.style.color = EMERALD }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = NAVY }}
                        >
                          <MdEdit style={{ fontSize: 15 }} /> সম্পাদনা
                        </button>
                      )}
                      {canDeleteRow(authState, note) && (
                        <button
                          type="button"
                          className="notes-btn"
                          onClick={() => setDeleteNoteData(note)}
                          aria-label="নোট মুছুন"
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            minHeight: 38, padding: '8px 13px', borderRadius: 10,
                            background: '#fff', color: '#dc2626',
                            border: '1.5px solid #fecaca',
                            fontSize: 12.5, fontWeight: 700, fontFamily: FONT, cursor: 'pointer',
                            WebkitTapHighlightColor: 'transparent',
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.borderColor = '#fca5a5' }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = '#fecaca' }}
                        >
                          <MdDelete style={{ fontSize: 15 }} /> মুছুন
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Edit/Create Modal Overlay */}
        {editingNote && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(10,22,40,0.62)', backdropFilter: 'blur(4px)',
            zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 16, boxSizing: 'border-box', animation: 'fadeIn 0.2s ease-out'
          }}>
            <div style={{
              background: '#fff', width: '100%', maxWidth: 500, borderRadius: 20,
              overflow: 'hidden', display: 'flex', flexDirection: 'column',
              boxShadow: '0 24px 48px rgba(10,22,40,0.35)',
              animation: 'slideUp 0.3s ease-out', margin: 'auto',
              maxHeight: '92dvh', boxSizing: 'border-box',
            }}>
              {/* Modal Header */}
              <div style={{
                position: 'relative', overflow: 'hidden', flexShrink: 0,
                padding: '18px 20px',
                background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 60%,#0a2e2a 135%)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
              }}>
                <div aria-hidden="true" style={{
                  position: 'absolute', left: 0, right: 0, bottom: 0, height: 2,
                  background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
                }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 11, flexShrink: 0,
                    background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(110,231,183,0.35)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <MdEditNote style={{ fontSize: 20, color: '#6ee7b7' }} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: 17, fontWeight: 800, color: '#f8fafc', fontFamily: FONT, lineHeight: 1.3 }}>
                      {editingNote.id ? 'নোট এডিট করুন' : 'নতুন নোট'}
                    </h3>
                    <p style={{ fontSize: 12, color: 'rgba(203,225,219,0.8)', fontFamily: FONT, marginTop: 1 }}>
                      শিরোনাম ও বিবরণ লিখে সেভ করুন
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="notes-btn"
                  onClick={() => setEditingNote(null)}
                  aria-label="বন্ধ করুন"
                  style={{
                    width: 36, height: 36, borderRadius: '50%', flexShrink: 0, padding: 0,
                    background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.18)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                    WebkitTapHighlightColor: 'transparent',
                  }}
                >
                  <MdClose style={{ fontSize: 19, color: '#e2e8f0' }} />
                </button>
              </div>

              {/* Modal Body */}
              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 18, overflowY: 'auto', boxSizing: 'border-box' }}>
                <div>
                  <label htmlFor="note-title" style={labelStyle}>শিরোনাম</label>
                  <input
                    id="note-title"
                    type="text"
                    value={editingNote.title || ''}
                    onChange={e => setEditingNote({ ...editingNote, title: e.target.value })}
                    placeholder="নোটের শিরোনাম দিন..."
                    className="notes-field"
                    style={{ ...fieldStyle, fontWeight: 600 }}
                    autoFocus
                  />
                </div>

                <div>
                  <label htmlFor="note-content" style={labelStyle}>বিস্তারিত বিবরণ</label>
                  <textarea
                    id="note-content"
                    value={editingNote.content || ''}
                    onChange={e => setEditingNote({ ...editingNote, content: e.target.value })}
                    placeholder="এখানে নোট লিখুন..."
                    className="notes-field"
                    style={{ ...fieldStyle, minHeight: 140, resize: 'vertical', fontSize: 14.5, lineHeight: 1.65 }}
                  />
                </div>

                <div>
                  <span style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <MdColorLens style={{ fontSize: 16, color: EMERALD }} /> নোটের রঙ
                  </span>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {COLORS.map(c => {
                      const active = (editingNote.color || COLORS[0].bg) === c.bg
                      return (
                        <button
                          key={c.bg}
                          type="button"
                          className="notes-swatch"
                          aria-label="নোটের রঙ নির্বাচন করুন"
                          aria-pressed={active}
                          onClick={() => setEditingNote({ ...editingNote, color: c.bg })}
                          style={{
                            width: 40, height: 40, borderRadius: '50%', padding: 0,
                            background: c.bg, cursor: 'pointer',
                            border: active ? `2.5px solid ${c.accent}` : `1.5px solid ${c.accent}44`,
                            boxShadow: active ? `0 4px 12px ${c.accent}44` : 'none',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            transform: active ? 'scale(1.08)' : 'scale(1)',
                            transition: 'transform 0.15s, box-shadow 0.15s, border-color 0.15s',
                            WebkitTapHighlightColor: 'transparent',
                          }}
                        >
                          {active && <MdCheck style={{ fontSize: 18, color: c.accent }} />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div style={{
                padding: '16px 20px', background: '#f8fafc', borderTop: '1px solid #e6edf5',
                display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', flexShrink: 0,
                boxSizing: 'border-box',
              }}>
                <button
                  type="button"
                  className="notes-btn"
                  onClick={() => setEditingNote(null)}
                  style={{
                    minHeight: 48, padding: '12px 20px', borderRadius: 12,
                    background: '#fff', color: '#475569', border: '1.5px solid #dbe5f0',
                    fontSize: 14, fontWeight: 700, fontFamily: FONT, cursor: 'pointer',
                    WebkitTapHighlightColor: 'transparent',
                  }}
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  className="notes-btn"
                  onClick={saveNote}
                  disabled={!editingNote.title}
                  style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                    minHeight: 48, padding: '12px 24px', borderRadius: 12, border: 'none',
                    background: editingNote.title
                      ? 'linear-gradient(135deg,#10b981,#059669)'
                      : '#cbd5e1',
                    color: '#fff', fontSize: 14.5, fontWeight: 700, fontFamily: FONT,
                    cursor: editingNote.title ? 'pointer' : 'not-allowed',
                    boxShadow: editingNote.title ? '0 8px 20px rgba(5,150,105,0.3)' : 'none',
                    WebkitTapHighlightColor: 'transparent',
                  }}
                >
                  <MdCheck style={{ fontSize: 20 }} /> সেভ করুন
                </button>
              </div>
            </div>
          </div>
        )}

        <DeleteConfirmModal
          isOpen={!!deleteNoteData}
          onClose={() => setDeleteNoteData(null)}
          onConfirm={handleDeleteConfirm}
          memberName={deleteNoteData?.title}
          loading={deleteLoading}
        />
      </div>
    </>
  )
}

export default NotesPage
