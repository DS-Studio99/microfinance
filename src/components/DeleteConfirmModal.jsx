import React from 'react'
import { MdWarning, MdDelete, MdClose, MdPerson } from 'react-icons/md'

/**
 * Delete confirmation — professional navy danger modal.
 * Visual layer only: open/close/confirm/loading behavior unchanged.
 * All padding/margin is inline style (global unlayered reset in
 * index.css kills Tailwind spacing utilities); the scoped <style>
 * below only carries responsive shell rules and focus rings.
 */

const FONT = "'Hind Siliguri', sans-serif"
const NAVY = '#0d1f3c'
const GOLD = '#d9c07a'

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, memberName, loading }) => {
  if (!isOpen) return null

  return (
    <div
      className="dcm-backdrop"
      style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', justifyContent: 'center', background: 'rgba(10,22,40,0.68)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <style>{`
        .dcm-backdrop { align-items: flex-end; }
        .dcm-shell { border-radius: 20px 20px 0 0; max-height: 92dvh; }
        @media (min-width: 640px) {
          .dcm-backdrop { align-items: center; }
          .dcm-shell { border-radius: 20px; width: calc(100% - 32px); }
        }
        .dcm-btn:focus-visible { outline: 2px solid #10b981; outline-offset: 2px; }
        .dcm-btn:active:not(:disabled) { transform: scale(0.985); }
        @media (prefers-reduced-motion: reduce) { .dcm-shell { animation: none !important; } }
      `}</style>

      <div
        className="dcm-shell"
        role="alertdialog"
        aria-modal="true"
        aria-label="সদস্য মুছে ফেলুন"
        style={{
          background: '#fff',
          width: '100%', maxWidth: 430,
          animation: 'slideUp 0.28s cubic-bezier(0.22,1,0.36,1)',
          boxShadow: '0 24px 60px rgba(10,22,40,0.42)',
          overflowY: 'auto', overflowX: 'hidden',
          boxSizing: 'border-box', minWidth: 0,
        }}
      >
        {/* ── Navy danger header ── */}
        <div style={{
          position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(120deg,#0a1628 0%,#0d1f3c 58%,#2a1215 140%)',
          padding: '16px clamp(14px, 4vw, 20px) 15px',
          boxSizing: 'border-box',
        }}>
          <div aria-hidden="true" style={{ position: 'absolute', top: -55, right: -35, width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle, rgba(220,38,38,0.26), transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, background: `linear-gradient(90deg, transparent, ${GOLD}, rgba(248,113,113,0.6), transparent)` }} />

          {/* Sheet handle */}
          <div aria-hidden="true" style={{ position: 'relative', display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div style={{ width: 38, height: 4, borderRadius: 999, background: 'rgba(255,255,255,0.28)' }} />
          </div>

          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 15, flexShrink: 0,
              background: 'linear-gradient(140deg, rgba(220,38,38,0.30), rgba(185,28,28,0.18))',
              border: '1px solid rgba(248,113,113,0.5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 20px rgba(185,28,28,0.35)',
            }}>
              <MdWarning style={{ fontSize: 25, color: '#fca5a5' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{ fontSize: 17.5, fontWeight: 800, color: '#f8fafc', fontFamily: FONT, lineHeight: 1.35 }}>
                সদস্য মুছে ফেলুন
              </h2>
              <p style={{ fontSize: 12, color: 'rgba(203,225,219,0.85)', fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>
                এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না
              </p>
            </div>
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={onClose}
              className="dcm-btn"
              style={{
                width: 38, height: 38, boxSizing: 'border-box', padding: 0, flexShrink: 0,
                borderRadius: 11, border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.08)', color: '#e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <MdClose style={{ fontSize: 19 }} />
            </button>
          </div>
        </div>

        {/* ── Body ── */}
        <div style={{ padding: '17px clamp(14px, 4vw, 20px) 4px', boxSizing: 'border-box' }}>
          {memberName && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              background: '#fef2f2', border: '1px solid #fecaca',
              borderRadius: 14, padding: '11px 13px', marginBottom: 14,
              boxSizing: 'border-box', minWidth: 0,
            }}>
              <span style={{
                width: 36, height: 36, borderRadius: 11, flexShrink: 0,
                background: '#fff', border: '1px solid #fecaca',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <MdPerson style={{ fontSize: 19, color: '#b91c1c' }} />
              </span>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 11.5, color: '#b45309', fontFamily: FONT, fontWeight: 600, lineHeight: 1.45 }}>মুছে ফেলা হবে</p>
                <p style={{ fontSize: 15, fontWeight: 800, color: NAVY, fontFamily: FONT, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{memberName}</p>
              </div>
            </div>
          )}
          <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.7, fontFamily: FONT, textAlign: 'center', padding: '0 4px' }}>
            আপনি কি নিশ্চিত যে এই সদস্যকে মুছে ফেলতে চান?<br />
            <span style={{ color: '#b91c1c', fontWeight: 700 }}>এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।</span>
          </p>
        </div>

        {/* ── Buttons ── */}
        <div style={{
          display: 'flex', gap: 10,
          padding: '16px clamp(14px, 4vw, 20px) calc(16px + env(safe-area-inset-bottom, 0px))',
          boxSizing: 'border-box',
        }}>
          <button
            id="delete-cancel-btn"
            type="button"
            onClick={onClose}
            disabled={loading}
            className="dcm-btn"
            style={{
              flex: 1, minHeight: 52, boxSizing: 'border-box', padding: '0 14px',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              background: '#fff', border: '1.5px solid #dbe5f0', borderRadius: 13,
              color: '#475569', cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.65 : 1,
              fontSize: 14.5, fontWeight: 700, fontFamily: FONT,
              transition: 'background 0.2s, opacity 0.2s, transform 0.15s',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            বাতিল
          </button>
          <button
            id="delete-confirm-btn"
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="dcm-btn"
            style={{
              flex: 1, minHeight: 52, boxSizing: 'border-box', padding: '0 14px',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              borderRadius: 13, border: 'none',
              background: loading ? '#fca5a5' : 'linear-gradient(135deg,#dc2626,#b91c1c)',
              color: '#fff', fontSize: 14.5, fontWeight: 700, fontFamily: FONT,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: loading ? 'none' : '0 8px 20px rgba(220,38,38,0.34)',
              transition: 'background 0.2s, box-shadow 0.2s, transform 0.15s',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            {loading ? (
              <><span className="spinner" style={{ width: 17, height: 17, flexShrink: 0, border: '2.5px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} />মুছছে...</>
            ) : (
              <><MdDelete style={{ fontSize: 18 }} />হ্যাঁ, মুছে ফেলুন</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmModal
