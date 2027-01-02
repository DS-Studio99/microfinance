import React, { useEffect, useRef, useState } from 'react'
import BrandEmblem from './BrandEmblem'

/**
 * Splash v2 — cinematic brand sequence (~2.65s), routes/auth load underneath.
 * Darkness → light line + converging particles → geometric mark assembles
 * in 3D (ring draws, bars rise, gold trend line) → name letters reveal →
 * tagline → thin progress line → soft fade into login. Tap to skip.
 * Reduced motion: short fade. onFinish contract unchanged.
 */
const NAME = 'SM BRAC PANEL'
const PARTICLES = [
  { x: '-150px', y: '-90px', d: '0s' },
  { x: '140px', y: '-110px', d: '0.08s' },
  { x: '-170px', y: '40px', d: '0.14s' },
  { x: '165px', y: '70px', d: '0.05s' },
  { x: '-80px', y: '-150px', d: '0.18s' },
  { x: '90px', y: '140px', d: '0.11s' },
  { x: '-120px', y: '130px', d: '0.2s' },
  { x: '180px', y: '-30px', d: '0.16s' },
]

const SplashScreen = ({ onFinish }) => {
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(false)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const total = reduce ? 750 : 2650
    const finish = () => {
      if (doneRef.current) return
      doneRef.current = true
      onFinish()
    }
    const t1 = setTimeout(() => setLeaving(true), total - 420)
    const t2 = setTimeout(finish, total)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [onFinish])

  const skip = () => {
    if (doneRef.current) return
    setLeaving(true)
    setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true
        onFinish()
      }
    }, 260)
  }

  return (
    <div
      role="status"
      aria-label="SM Brac Panel লোড হচ্ছে"
      onClick={skip}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(900px 520px at 50% 30%, rgba(13,84,74,0.35), transparent 62%),' +
          'radial-gradient(760px 480px at 85% 105%, rgba(15,42,78,0.5), transparent 60%),' +
          'linear-gradient(168deg, #04070f 0%, #060d1c 52%, #03060d 100%)',
        opacity: leaving ? 0 : 1,
        transform: leaving ? 'scale(1.025)' : 'scale(1)',
        transition: 'opacity 0.42s cubic-bezier(0.4,0,0.2,1), transform 0.42s cubic-bezier(0.4,0,0.2,1)',
      }}
    >
      {/* faint fine grid + vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,184,220,0.045) 1px, transparent 1px),' +
            'linear-gradient(90deg, rgba(148,184,220,0.045) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 70% 60% at 50% 45%, black, transparent)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 45%, black, transparent)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 45%, transparent 46%, rgba(0,0,0,0.55) 100%)' }}
      />

      <div className="relative z-10 flex flex-col items-center px-8">
        <div className="relative flex items-center justify-center" style={{ width: 280, height: 210 }}>
          {/* converging particles */}
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="particle-converge absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: 3,
                height: 3,
                background: i % 3 === 0 ? '#f5d08a' : '#5eead4',
                boxShadow: '0 0 8px rgba(94,234,212,0.8)',
                '--px': p.x,
                '--py': p.y,
                animationDelay: p.d,
              }}
            />
          ))}
          {/* opening light line */}
          <span aria-hidden="true" className="light-line absolute left-1/2 top-1/2" />
          {/* halo */}
          <span
            aria-hidden="true"
            className="halo-in absolute rounded-full"
            style={{
              width: 190,
              height: 190,
              background: 'radial-gradient(circle, rgba(16,185,129,0.20), transparent 65%)',
              filter: 'blur(6px)',
            }}
          />
          <BrandEmblem size={128} variant="splash" />
        </div>

        {/* name — letter reveal */}
        <h1
          aria-label="SM Brac Panel"
          className="mt-4 text-center text-white"
          style={{
            fontSize: 'clamp(1.55rem, 6vw, 2.4rem)',
            fontWeight: 700,
            letterSpacing: '0.32em',
            textIndent: '0.32em',
            lineHeight: 1.25,
          }}
        >
          {NAME.split('').map((ch, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="letter-in inline-block"
              style={{
                animationDelay: `${1.35 + i * 0.045}s`,
                color: i < 2 ? '#5eead4' : '#f8fafc',
                whiteSpace: 'pre',
              }}
            >
              {ch}
            </span>
          ))}
        </h1>

        {/* gold hairline divider */}
        <span aria-hidden="true" className="hairline-in mt-5 block" />

        <p
          className="fade-late mt-5 text-center text-[15px] font-normal tracking-wide"
          style={{ color: 'rgba(203,213,225,0.82)', animationDelay: '1.95s' }}
        >
          সদস্য · ঋণ · কিস্তি — সব হিসাব এক জায়গায়
        </p>

        {/* thin progress line */}
        <div
          aria-hidden="true"
          className="mt-10 overflow-hidden"
          style={{ width: 180, height: 1.5, background: 'rgba(148,184,220,0.16)' }}
        >
          <div className="progress-line h-full" />
        </div>
      </div>

      <p
        aria-hidden="true"
        className="fade-late absolute bottom-8 left-0 right-0 text-center text-[11px] tracking-[0.28em]"
        style={{ color: 'rgba(148,163,184,0.55)', animationDelay: '2.1s' }}
      >
        MICROFINANCE MANAGEMENT
      </p>
    </div>
  )
}

export default SplashScreen
