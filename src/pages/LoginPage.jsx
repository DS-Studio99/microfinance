import React, { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdArrowForward } from 'react-icons/md'
import { RiShieldCheckLine } from 'react-icons/ri'
import {
  HiUsers,
  HiChartBar,
  HiClipboardDocumentList,
  HiBanknotes,
} from 'react-icons/hi2'
import toast from 'react-hot-toast'
import BrandEmblem from '../components/BrandEmblem'

const FEATURES = [
  { icon: HiUsers, label: 'সদস্য ও VO গ্রুপ', desc: 'সব সদস্যের তথ্য এক জায়গায়', color: '#60a5fa', bg: 'rgba(59,130,246,0.18)' },
  { icon: HiBanknotes, label: 'ঋণ ও কিস্তি', desc: 'আজ, আগামীকাল ও বকেয়া কিস্তির হিসাব', color: '#34d399', bg: 'rgba(16,185,129,0.18)' },
  { icon: HiChartBar, label: 'রিপোর্ট', desc: 'বকেয়া ও লেটকারী রিপোর্ট মুহূর্তে', color: '#fbbf24', bg: 'rgba(245,158,11,0.18)' },
  { icon: HiClipboardDocumentList, label: 'কালেকশন ও খাতা', desc: 'দৈনিক কালেকশন ও খাতা-লেখা তালিকা', color: '#c4b5fd', bg: 'rgba(139,92,246,0.20)' },
]

const CHIPS = [
  { icon: HiUsers, label: 'সদস্য', color: '#60a5fa' },
  { icon: HiBanknotes, label: 'কিস্তি', color: '#34d399' },
  { icon: HiChartBar, label: 'রিপোর্ট', color: '#fbbf24' },
  { icon: RiShieldCheckLine, label: 'নিরাপদ', color: '#c4b5fd' },
]

const LoginPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [focusedField, setFocusedField] = useState(null)
  const [shaking, setShaking] = useState(false)
  const cardRef = useRef(null)

  /* gentle 3D tilt (fine-pointer devices only; touch stays static) */
  const handleTilt = (e) => {
    const el = cardRef.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    const rx = -((e.clientY - r.top) / r.height - 0.5) * 7
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 8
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

  const inputWrap = (field) =>
    `relative rounded-2xl transition-shadow duration-200 ${
      focusedField === field
        ? 'shadow-[0_0_0_2px_rgba(139,92,246,0.65),0_10px_28px_rgba(124,58,237,0.25)]'
        : ''
    }`
  const inputCls =
    'w-full rounded-2xl border border-white/10 bg-white/[0.06] py-3.5 pl-12 pr-12 text-[15px] text-slate-100 placeholder:text-slate-500 outline-none transition-colors focus:border-transparent focus:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-55'

  return (
    <div
      className="relative flex min-h-dvh overflow-hidden"
      style={{
        background:
          'radial-gradient(1000px 560px at 88% -10%, rgba(124,58,237,0.50), transparent 60%),' +
          'radial-gradient(850px 520px at -12% 112%, rgba(16,185,129,0.34), transparent 60%),' +
          'radial-gradient(650px 460px at 55% 118%, rgba(245,158,11,0.20), transparent 60%),' +
          'linear-gradient(155deg, #0b0620 0%, #150a38 46%, #071a2e 100%)',
      }}
    >
      {/* perspective grid floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          left: '-25%',
          right: '-25%',
          bottom: '-14%',
          height: '48%',
          backgroundImage:
            'linear-gradient(rgba(129,140,248,0.15) 1px, transparent 1px),' +
            'linear-gradient(90deg, rgba(129,140,248,0.15) 1px, transparent 1px)',
          backgroundSize: '46px 46px',
          transform: 'perspective(560px) rotateX(64deg)',
          transformOrigin: 'bottom',
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
        }}
      />

      {/* ══ LEFT: brand scene (desktop) ══ */}
      <section className="relative z-10 hidden flex-1 flex-col items-center justify-center px-12 py-14 lg:flex">
        <div
          className="splash-rise flex flex-col items-center"
        >
          <BrandEmblem size={132} variant="login" />
          <h1
            className="mt-9 text-center text-4xl font-black tracking-tight text-white"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            SM{' '}
            <span
              style={{
                background: 'linear-gradient(92deg, #a5b4fc, #c4b5fd 45%, #6ee7b7)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Brac Panel
            </span>
          </h1>
          <p className="mt-3 max-w-sm text-center text-[15px] leading-relaxed text-violet-200/85">
            সদস্য, VO গ্রুপ, ঋণ ও কিস্তির সম্পূর্ণ হিসাব — স্মার্ট ও নিরাপদ প্যানেলে
          </p>
        </div>

        <div className="mt-10 grid w-full max-w-md grid-cols-2 gap-3">
          {FEATURES.map(({ icon: Icon, label, desc, color, bg }, i) => (
            <div
              key={label}
              style={{ animationDelay: `${0.25 + i * 0.11}s` }}
              className="splash-rise rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-md transition-transform duration-300 hover:-translate-y-1"
            >
              <div
                className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl text-lg"
                style={{ background: bg, color }}
              >
                <Icon />
              </div>
              <p className="text-sm font-bold text-white">{label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══ RIGHT / MOBILE: login card ══ */}
      <main className="relative z-10 flex w-full flex-col items-center justify-center px-5 py-10 sm:px-8 lg:w-[520px] lg:shrink-0">
        {/* mobile brand header */}
        <div
          className="splash-rise mb-7 flex flex-col items-center lg:hidden"
        >
          <BrandEmblem size={96} variant="login" />
          <h1
            className="mt-6 text-center text-[28px] font-black tracking-tight text-white"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            SM{' '}
            <span
              style={{
                background: 'linear-gradient(92deg, #a5b4fc, #c4b5fd 45%, #6ee7b7)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Brac Panel
            </span>
          </h1>
          <p className="mt-1.5 text-center text-sm text-violet-200/85">
            সদস্য · ঋণ · কিস্তি — সব হিসাব এক জায়গায়
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {CHIPS.map(({ icon: Icon, label, color }, i) => (
              <span
                key={label}
                className="splash-rise flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[13px] font-semibold text-white backdrop-blur-md"
                style={{ animationDelay: `${0.3 + i * 0.09}s` }}
              >
                <Icon style={{ color }} />
                {label}
              </span>
            ))}
          </div>
        </div>

        <div style={{ perspective: 1100 }} className="w-full max-w-[420px]">
          <div
            ref={cardRef}
            onPointerMove={handleTilt}
            onPointerLeave={resetTilt}
            style={{ transformStyle: 'preserve-3d', transition: 'transform 0.25s ease-out' }}
            className="relative rounded-[28px] border border-white/10 bg-white/[0.055] p-7 shadow-[0_36px_90px_rgba(2,6,23,0.65),inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-2xl sm:p-9"
          >
            {/* top gradient edge */}
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(196,181,253,0.85), rgba(110,231,183,0.7), transparent)' }}
            />

            <div className="mb-7" style={{ transform: 'translateZ(28px)' }}>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                অ্যাডমিন অ্যাকাউন্ট
              </p>
              <h2 className="text-[26px] font-extrabold leading-snug text-white">স্বাগতম 👋</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">
                আপনার ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন
              </p>
            </div>

            <form
              onSubmit={handleLogin}
              className={shaking ? 'login-shake' : undefined}
              onAnimationEnd={() => setShaking(false)}
              style={{ transform: 'translateZ(20px)' }}
              noValidate
            >
              <div className="mb-5">
                <label htmlFor="login-email" className="mb-2 block text-[13px] font-bold text-violet-200">
                  ইমেইল ঠিকানা
                </label>
                <div className={inputWrap('email')}>
                  <MdEmail
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl transition-colors ${
                      focusedField === 'email' ? 'text-violet-300' : 'text-violet-400/70'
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

              <div className="mb-2">
                <label htmlFor="login-password" className="mb-2 block text-[13px] font-bold text-violet-200">
                  পাসওয়ার্ড
                </label>
                <div className={inputWrap('password')}>
                  <MdLock
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl transition-colors ${
                      focusedField === 'password' ? 'text-violet-300' : 'text-violet-400/70'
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
                    className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center rounded-lg p-1.5 text-xl text-slate-500 transition-colors hover:text-violet-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                  >
                    {showPassword ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </div>

              <div aria-hidden="true" className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-semibold tracking-wider text-slate-500">নিরাপদ সংযোগ</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <button
                id="login-btn"
                type="submit"
                disabled={loading}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl py-4 text-base font-extrabold text-white shadow-[0_14px_36px_rgba(124,58,237,0.50)] transition-opacity disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#150a38]"
                style={{ background: 'linear-gradient(120deg, #6d28d9 0%, #4f46e5 48%, #059669 130%)' }}
              >
                {/* shine sweep */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                />
                {loading ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    />
                    লগইন হচ্ছে...
                  </>
                ) : (
                  <>
                    লগইন করুন
                    <MdArrowForward aria-hidden="true" className="text-lg transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500" style={{ transform: 'translateZ(14px)' }}>
              <RiShieldCheckLine aria-hidden="true" className="text-[15px] text-emerald-400" />
              শুধুমাত্র অনুমোদিত অ্যাডমিনের জন্য
            </p>
          </div>
        </div>

        <p className="mt-7 hidden text-xs tracking-wide text-violet-300/50 lg:block">
          © ২০২৭ SM Brac Panel
        </p>
      </main>
    </div>
  )
}

export default LoginPage
