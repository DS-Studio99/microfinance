import React, { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdArrowForward } from 'react-icons/md'
import { RiShieldCheckLine } from 'react-icons/ri'
import toast from 'react-hot-toast'
import BrandEmblem from '../components/BrandEmblem'

/**
 * Login v2 — premium fintech panel. Deep navy, emerald accent, gold
 * hairlines, glass depth, staggered entrance. Auth logic identical to
 * before: same Supabase sign-in, same Bengali error toasts, same
 * loading / show-password behaviour. Only the visual layer changed.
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

  const fieldWrap = (field) =>
    `relative rounded-xl transition-all duration-300 ${
      focusedField === field
        ? 'shadow-[0_0_0_1px_rgba(52,211,153,0.75),0_0_0_5px_rgba(16,185,129,0.14),0_14px_34px_rgba(0,0,0,0.45)]'
        : 'shadow-[0_0_0_1px_rgba(148,184,220,0.14)]'
    }`
  const inputCls =
    'w-full rounded-xl border-0 bg-[#0a1322]/90 py-[15px] pl-12 pr-12 text-[15px] text-slate-50 placeholder:text-slate-500 outline-none transition-colors focus:bg-[#0c1729] disabled:cursor-not-allowed disabled:opacity-55'

  const brandName = (
    <span style={{ letterSpacing: '0.30em', textIndent: '0.30em' }}>
      <span style={{ color: '#5eead4' }}>SM</span>{' '}
      <span className="text-slate-50">BRAC PANEL</span>
    </span>
  )

  return (
    <div
      className="relative flex min-h-dvh overflow-hidden"
      style={{
        background:
          'radial-gradient(900px 540px at 50% -8%, rgba(13,84,74,0.38), transparent 62%),' +
          'radial-gradient(820px 520px at 92% 108%, rgba(15,42,78,0.55), transparent 60%),' +
          'linear-gradient(168deg, #04070f 0%, #060d1c 52%, #03060d 100%)',
      }}
    >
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
      <section className="relative z-10 hidden flex-1 flex-col justify-center px-16 py-14 lg:flex xl:px-24">
        <div className="panel-in" style={{ animationDelay: '0.05s' }}>
          <BrandEmblem size={104} variant="login" />
          <h1 className="mt-10 text-[34px] font-bold leading-tight">{brandName}</h1>
          <span aria-hidden="true" className="mt-6 block h-px w-16" style={{ background: 'linear-gradient(90deg, #f5d08a, transparent)' }} />
          <p className="mt-6 max-w-md text-[17px] leading-relaxed text-slate-300/90">
            সদস্য, VO গ্রুপ, ঋণ ও কিস্তির সম্পূর্ণ হিসাব —
            নির্ভরযোগ্য ও নিরাপদ প্যানেলে।
          </p>
        </div>

        <dl className="panel-in mt-12 max-w-md" style={{ animationDelay: '0.22s' }}>
          {[
            ['সদস্য ও VO', 'সব সদস্যের তথ্য এক জায়গায়'],
            ['ঋণ ও কিস্তি', 'আজ, আগামীকাল ও বকেয়ার হিসাব'],
            ['রিপোর্ট ও খাতা', 'বকেয়া, লেটকারী ও কালেকশন'],
          ].map(([k, v]) => (
            <div
              key={k}
              className="flex items-baseline justify-between gap-8 border-t py-4"
              style={{ borderColor: 'rgba(148,184,220,0.12)' }}
            >
              <dt className="text-sm font-semibold tracking-wide text-slate-100">{k}</dt>
              <dd className="text-right text-sm text-slate-400">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ══ RIGHT / MOBILE: login panel ══ */}
      <main className="relative z-10 flex w-full flex-col items-center justify-center px-5 py-10 sm:px-8 lg:w-[540px] lg:shrink-0">
        {/* mobile brand header */}
        <div className="panel-in mb-8 flex flex-col items-center lg:hidden" style={{ animationDelay: '0.02s' }}>
          <BrandEmblem size={84} variant="login" />
          <h1 className="mt-6 text-center text-[21px] font-bold">{brandName}</h1>
          <p className="mt-2.5 text-center text-sm text-slate-400">
            সদস্য · ঋণ · কিস্তি — সব হিসাব এক জায়গায়
          </p>
        </div>

        <div style={{ perspective: 1200 }} className="w-full max-w-[420px]">
          <div
            ref={cardRef}
            onPointerMove={handleTilt}
            onPointerLeave={resetTilt}
            style={{
              transformStyle: 'preserve-3d',
              transition: 'transform 0.35s cubic-bezier(0.22,1,0.36,1)',
              background: 'linear-gradient(165deg, rgba(17,29,50,0.82), rgba(8,15,28,0.88))',
              boxShadow:
                '0 40px 90px rgba(0,0,0,0.60), 0 12px 28px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}
            className="panel-in relative rounded-3xl p-7 backdrop-blur-2xl sm:p-9"
          >
            {/* gradient border */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-3xl"
              style={{
                padding: 1,
                background:
                  'linear-gradient(160deg, rgba(94,234,212,0.45), rgba(148,184,220,0.14) 38%, rgba(245,208,138,0.30) 78%, rgba(148,184,220,0.08))',
                WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            />

            <div className="field-in mb-8" style={{ animationDelay: '0.16s', transform: 'translateZ(24px)' }}>
              <p className="mb-2.5 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.30em] text-teal-300/90">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                অ্যাডমিন অ্যাকাউন্ট
              </p>
              <h2 className="text-[27px] font-bold leading-snug text-slate-50">স্বাগতম</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                আপনার ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন
              </p>
            </div>

            <form
              onSubmit={handleLogin}
              className={shaking ? 'login-shake' : undefined}
              onAnimationEnd={() => setShaking(false)}
              style={{ transform: 'translateZ(18px)' }}
              noValidate
            >
              <div className="field-in mb-5" style={{ animationDelay: '0.26s' }}>
                <label htmlFor="login-email" className="mb-2 block text-[13px] font-semibold tracking-wide text-slate-300">
                  ইমেইল ঠিকানা
                </label>
                <div className={fieldWrap('email')}>
                  <MdEmail
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[19px] transition-colors ${
                      focusedField === 'email' ? 'text-teal-300' : 'text-slate-500'
                    }`}
                  />
                  <input
                    id="login-email"
                    type="email"
                    className={inputCls}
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

              <div className="field-in mb-7" style={{ animationDelay: '0.36s' }}>
                <label htmlFor="login-password" className="mb-2 block text-[13px] font-semibold tracking-wide text-slate-300">
                  পাসওয়ার্ড
                </label>
                <div className={fieldWrap('password')}>
                  <MdLock
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[19px] transition-colors ${
                      focusedField === 'password' ? 'text-teal-300' : 'text-slate-500'
                    }`}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className={inputCls}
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
                    className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center rounded-lg p-1.5 text-[19px] text-slate-500 transition-colors hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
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
                  className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl py-[15px] text-base font-bold tracking-wide text-[#04120c] shadow-[0_16px_38px_rgba(16,185,129,0.32),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-200 hover:shadow-[0_20px_46px_rgba(16,185,129,0.42),inset_0_1px_0_rgba(255,255,255,0.35)] active:translate-y-px active:shadow-[0_8px_22px_rgba(16,185,129,0.30)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060d1c]"
                  style={{ background: 'linear-gradient(120deg, #5eead4 0%, #34d399 42%, #059669 100%)' }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                  {loading ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-5 w-5 animate-spin rounded-full border-2 border-[#04120c]/30 border-t-[#04120c]"
                      />
                      লগইন হচ্ছে...
                    </>
                  ) : (
                    <>
                      লগইন করুন
                      <MdArrowForward aria-hidden="true" className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <p
              className="field-in mt-7 flex items-center justify-center gap-1.5 text-center text-xs tracking-wide text-slate-500"
              style={{ animationDelay: '0.56s', transform: 'translateZ(12px)' }}
            >
              <RiShieldCheckLine aria-hidden="true" className="text-[15px] text-emerald-400/90" />
              নিরাপদ লগইন · শুধুমাত্র অনুমোদিত অ্যাডমিনের জন্য
            </p>
          </div>
        </div>

        <p className="panel-in mt-8 text-[11px] tracking-[0.24em] text-slate-600" style={{ animationDelay: '0.65s' }}>
          © ২০২৭ SM BRAC PANEL
        </p>
      </main>
    </div>
  )
}

export default LoginPage
