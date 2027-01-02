import React, { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdArrowForward } from 'react-icons/md'
import { RiShieldCheckLine } from 'react-icons/ri'
import toast from 'react-hot-toast'
import BrandEmblem from '../components/BrandEmblem'

/**
 * Login v4 — 100% mobile responsive: full page fits one viewport
 * height (dvh-clamp scaling, compact padding), no scroll on phones.
 * v3 professional form rebuild.
 *
 * Root cause of the broken v2 layout: index.css has an UNLAYERED global
 * reset `* { margin: 0; padding: 0 }`, which beats Tailwind v4's layered
 * utilities — every padding/margin class silently computed to 0 (card padding,
 * input left padding, page padding all vanished on the phone).
 * Fix here: ALL spacing on this page is inline style, which the reset
 * cannot override. (Global fix deliberately not done: it would change
 * the approved splash and kisti pages, which also use those utilities.)
 *
 * Auth logic identical: same Supabase sign-in, same Bengali error
 * toasts, same loading / show-password behaviour.
 */
const LoginPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [focusedField, setFocusedField] = useState(null)
  const [shaking, setShaking] = useState(false)
  const cardRef = useRef(null)

  /* subtle 3D tilt (fine-pointer devices only; touch stays static) */
  const handleTilt = (e) => {
    const el = cardRef.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    const rx = -((e.clientY - r.top) / r.height - 0.5) * 4
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 5
    el.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
  }
  const resetTilt = () => {
    if (cardRef.current) cardRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)'
  }

  const shake = () => {
    setShaking(false)
    requestAnimationFrame(() => setShaking(true))
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error('ইমেইল এবং পাসওয়ার্ড প্রবেশ করুন')
      shake()
      return
    }
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        toast.error('ইমেইল বা পাসওয়ার্ড ভুল হয়েছে')
        shake()
      }
    } catch {
      toast.error('লগইন করতে সমস্যা হয়েছে')
      shake()
    } finally {
      setLoading(false)
    }
  }

  /* ── spacing tokens (inline: immune to the global reset) ── */
  const fieldStyle = (field) => ({
    position: 'relative',
    borderRadius: 14,
    transition: 'box-shadow 0.25s ease',
    boxShadow:
      focusedField === field
        ? '0 0 0 1.5px rgba(52,211,153,0.85), 0 0 0 5px rgba(16,185,129,0.15)'
        : '0 0 0 1px rgba(148,184,220,0.18)',
  })
  const inputStyle = {
    width: '100%',
    height: 50,
    boxSizing: 'border-box',
    borderRadius: 13,
    border: 'none',
    outline: 'none',
    background: 'rgba(7,13,24,0.92)',
    padding: '0 48px 0 50px',
    fontSize: 16,
    color: '#f1f5f9',
    fontFamily: 'inherit',
  }
  const labelStyle = {
    display: 'block',
    fontSize: 13.5,
    lineHeight: 1.45,
    fontWeight: 600,
    color: '#cbd5e1',
    marginBottom: 6,
  }
  const iconStyle = (field) => ({
    position: 'absolute',
    left: 16,
    top: '50%',
    transform: 'translateY(-50%)',
    fontSize: 20,
    pointerEvents: 'none',
    color: focusedField === field ? '#5eead4' : '#64748b',
    transition: 'color 0.25s ease',
  })

  const brandName = (
    <span style={{ letterSpacing: '0.28em', textIndent: '0.28em' }}>
      <span style={{ color: '#5eead4' }}>SM</span>{' '}
      <span style={{ color: '#f8fafc' }}>BRAC PANEL</span>
    </span>
  )

  return (
    <div
      className="relative flex min-h-dvh"
      style={{
        minHeight: '100dvh',
        overflowX: 'hidden',
        background:
          'radial-gradient(900px 540px at 50% -8%, rgba(13,84,74,0.38), transparent 62%),' +
          'radial-gradient(820px 520px at 92% 108%, rgba(15,42,78,0.55), transparent 60%),' +
          'linear-gradient(168deg, #04070f 0%, #060d1c 52%, #03060d 100%)',
      }}
    >
      <style>{`
        @media (max-height: 560px) {
          .login-tagline, .login-footer, .login-eyebrow { display: none !important; }
        }
        @media (max-height: 470px) {
          .login-subtitle { display: none !important; }
        }
      `}</style>
      {/* slow aurora + fine grid + vignette */}
      <div aria-hidden="true" className="aurora pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,184,220,0.04) 1px, transparent 1px),' +
            'linear-gradient(90deg, rgba(148,184,220,0.04) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 42%, black, transparent)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 42%, black, transparent)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 42%, transparent 48%, rgba(0,0,0,0.55) 100%)' }}
      />

      {/* ══ LEFT: brand statement (desktop) ══ */}
      <section
        className="relative z-10 hidden flex-1 flex-col justify-center lg:flex"
        style={{ padding: '56px 72px', minWidth: 0 }}
      >
        <div className="panel-in" style={{ animationDelay: '0.05s' }}>
          <BrandEmblem size={104} variant="login" />
          <h1 style={{ marginTop: 40, fontSize: 32, fontWeight: 700, lineHeight: 1.25 }}>{brandName}</h1>
          <span
            aria-hidden="true"
            style={{
              display: 'block',
              marginTop: 24,
              height: 1,
              width: 64,
              background: 'linear-gradient(90deg, #f5d08a, transparent)',
            }}
          />
          <p style={{ marginTop: 24, maxWidth: 440, fontSize: 17, lineHeight: 1.7, color: 'rgba(203,213,225,0.92)' }}>
            সদস্য, VO গ্রুপ, ঋণ ও কিস্তির সম্পূর্ণ হিসাব —
            নির্ভরযোগ্য ও নিরাপদ প্যানেলে।
          </p>
        </div>

        <dl className="panel-in" style={{ animationDelay: '0.22s', marginTop: 48, maxWidth: 440 }}>
          {[
            ['সদস্য ও VO', 'সব সদস্যের তথ্য এক জায়গায়'],
            ['ঋণ ও কিস্তি', 'আজ, আগামীকাল ও বকেয়ার হিসাব'],
            ['রিপোর্ট ও খাতা', 'বকেয়া, লেটকারী ও কালেকশন'],
          ].map(([k, v]) => (
            <div
              key={k}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 32,
                borderTop: '1px solid rgba(148,184,220,0.12)',
                padding: '16px 0',
              }}
            >
              <dt style={{ fontSize: 14, fontWeight: 600, color: '#f1f5f9' }}>{k}</dt>
              <dd style={{ fontSize: 14, color: '#94a3b8', textAlign: 'right' }}>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ══ RIGHT / MOBILE: login panel ══ */}
      <main
        className="relative z-10 flex w-full flex-col items-center justify-center lg:shrink-0"
        style={{ padding: 'clamp(12px, 2dvh, 18px) 16px', boxSizing: 'border-box', minWidth: 0 }}
      >
        {/* mobile brand header */}
        <div
          className="panel-in flex flex-col items-center lg:hidden"
          style={{ animationDelay: '0.02s', marginBottom: 'clamp(12px, 2.2dvh, 20px)' }}
        >
          <BrandEmblem size="clamp(48px, 10.5dvh, 84px)" variant="login" />
          <h1 style={{ marginTop: 'clamp(8px, 1.6dvh, 14px)', fontSize: 'clamp(18px, 5.2vw, 22px)', lineHeight: 1.25, fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap' }}>{brandName}</h1>
          <p className="login-tagline" style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5, color: '#94a3b8', textAlign: 'center' }}>
            সদস্য · ঋণ · কিস্তি — সব হিসাব এক জায়গায়
          </p>
        </div>

        <div style={{ perspective: 1200, width: '100%', maxWidth: 420, minWidth: 0 }}>
          <div
            ref={cardRef}
            onPointerMove={handleTilt}
            onPointerLeave={resetTilt}
            className="panel-in relative backdrop-blur-2xl"
            style={{
              transformStyle: 'preserve-3d',
              transition: 'transform 0.35s cubic-bezier(0.22,1,0.36,1)',
              background: 'linear-gradient(165deg, rgba(17,29,50,0.85), rgba(8,15,28,0.90))',
              borderRadius: 22,
              padding: 'clamp(18px, 3dvh, 24px) clamp(18px, 5vw, 24px)',
              boxSizing: 'border-box',
              boxShadow:
                '0 40px 90px rgba(0,0,0,0.60), 0 12px 28px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}
          >
            {/* gradient border */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                borderRadius: 22,
                padding: 1,
                background:
                  'linear-gradient(160deg, rgba(94,234,212,0.45), rgba(148,184,220,0.14) 38%, rgba(245,208,138,0.30) 78%, rgba(148,184,220,0.08))',
                WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            />

            <div className="field-in" style={{ animationDelay: '0.16s', marginBottom: 'clamp(12px, 2dvh, 18px)' }}>
              <p
                className="login-eyebrow"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  lineHeight: 1.5,
                  fontWeight: 600,
                  color: 'rgba(94,234,212,0.95)',
                  marginBottom: 6,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: '#34d399',
                    boxShadow: '0 0 10px rgba(52,211,153,0.9)',
                    flexShrink: 0,
                  }}
                />
                অ্যাডমিন অ্যাকাউন্ট
              </p>
              <h2 style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.25, color: '#f8fafc' }}>স্বাগতম</h2>
              <p className="login-subtitle" style={{ marginTop: 4, fontSize: 13.5, lineHeight: 1.45, color: '#94a3b8' }}>
                আপনার ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন
              </p>
            </div>

            <form
              onSubmit={handleLogin}
              className={shaking ? 'login-shake' : undefined}
              onAnimationEnd={() => setShaking(false)}
              noValidate
            >
              <div className="field-in" style={{ animationDelay: '0.26s', marginBottom: 14 }}>
                <label htmlFor="login-email" style={labelStyle}>
                  ইমেইল ঠিকানা
                </label>
                <div style={fieldStyle('email')}>
                  <MdEmail aria-hidden="true" style={iconStyle('email')} />
                  <input
                    id="login-email"
                    type="email"
                    style={inputStyle}
                    placeholder="উদাহরণ: admin@brac.net"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    disabled={loading}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="field-in" style={{ animationDelay: '0.36s', marginBottom: 18 }}>
                <label htmlFor="login-password" style={labelStyle}>
                  পাসওয়ার্ড
                </label>
                <div style={fieldStyle('password')}>
                  <MdLock aria-hidden="true" style={iconStyle('password')} />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    style={inputStyle}
                    placeholder="আপনার পাসওয়ার্ড লিখুন"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    disabled={loading}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখান'}
                    aria-pressed={showPassword}
                    style={{
                      position: 'absolute',
                      right: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      fontSize: 20,
                      color: '#64748b',
                    }}
                  >
                    {showPassword ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </div>

              <div className="field-in" style={{ animationDelay: '0.46s' }}>
                <button
                  id="login-btn"
                  type="submit"
                  disabled={loading}
                  className="group"
                  style={{
                    position: 'relative',
                    display: 'flex',
                    width: '100%',
                    height: 50,
                    boxSizing: 'border-box',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    overflow: 'hidden',
                    borderRadius: 13,
                    border: 'none',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: 16,
                    fontWeight: 700,
                    fontFamily: 'inherit',
                    color: '#04120c',
                    opacity: loading ? 0.65 : 1,
                    background: 'linear-gradient(120deg, #5eead4 0%, #34d399 42%, #059669 100%)',
                    boxShadow:
                      '0 16px 38px rgba(16,185,129,0.32), inset 0 1px 0 rgba(255,255,255,0.35)',
                  }}
                >
                  {loading ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="animate-spin"
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          border: '2px solid rgba(4,18,12,0.30)',
                          borderTopColor: '#04120c',
                        }}
                      />
                      লগইন হচ্ছে...
                    </>
                  ) : (
                    <>
                      লগইন করুন
                      <MdArrowForward aria-hidden="true" style={{ fontSize: 19 }} />
                    </>
                  )}
                </button>
              </div>
            </form>

            <p
              className="field-in"
              style={{
                animationDelay: '0.56s',
                marginTop: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                textAlign: 'center',
                fontSize: 12,
                lineHeight: 1.5,
                color: '#64748b',
              }}
            >
              <RiShieldCheckLine aria-hidden="true" style={{ fontSize: 16, color: 'rgba(52,211,153,0.9)', flexShrink: 0 }} />
              নিরাপদ লগইন · শুধুমাত্র অনুমোদিত অ্যাডমিনের জন্য
            </p>
          </div>
        </div>

        <p
          className="panel-in login-footer"
          style={{ animationDelay: '0.65s', marginTop: 'clamp(10px, 1.8dvh, 16px)', fontSize: 11, lineHeight: 1.5, letterSpacing: '0.22em', color: '#475569' }}
        >
          © ২০২৭ SM BRAC PANEL
        </p>
      </main>
    </div>
  )
}

export default LoginPage
