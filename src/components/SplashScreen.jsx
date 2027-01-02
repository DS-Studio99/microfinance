import React, { useEffect, useState } from 'react'
import { HiUsers, HiChartBar, HiShieldCheck } from 'react-icons/hi2'
import BrandEmblem from './BrandEmblem'

/**
 * Splash — brief brand moment (~1.3s); routes/auth load underneath.
 * CSS 3D coin flip-in, orbiting work chips (সদস্য / কিস্তি / নিরাপদ),
 * name reveal, progress shimmer, then a soft fade into the app.
 * No animation library here, so the first bundle stays light.
 */
const CHIPS = [
  { icon: HiUsers, label: 'সদস্য', x: '-118px', y: '-64px', delay: '0.35s', color: '#60a5fa' },
  { icon: HiChartBar, label: 'কিস্তি', x: '118px', y: '-58px', delay: '0.45s', color: '#34d399' },
  { icon: HiShieldCheck, label: 'নিরাপদ', x: '0px', y: '96px', delay: '0.55s', color: '#fbbf24' },
]

const SplashScreen = ({ onFinish }) => {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const total = reduce ? 700 : 1300
    const t1 = setTimeout(() => setLeaving(true), total - 280)
    const t2 = setTimeout(onFinish, total)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [onFinish])

  return (
    <div
      role="status"
      aria-label="SM Brac Panel লোড হচ্ছে"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(1100px 600px at 85% -10%, rgba(124,58,237,0.45), transparent 60%),' +
          'radial-gradient(900px 550px at -10% 110%, rgba(16,185,129,0.32), transparent 60%),' +
          'radial-gradient(700px 500px at 50% 115%, rgba(245,158,11,0.20), transparent 60%),' +
          'linear-gradient(160deg, #0b0620 0%, #150a38 45%, #071a2e 100%)',
        opacity: leaving ? 0 : 1,
        transform: leaving ? 'scale(1.04)' : 'scale(1)',
        transition: 'opacity 0.28s ease-in, transform 0.28s ease-in',
      }}
    >
      {/* faint perspective grid floor */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-25%',
          right: '-25%',
          bottom: '-12%',
          height: '46%',
          backgroundImage:
            'linear-gradient(rgba(129,140,248,0.16) 1px, transparent 1px),' +
            'linear-gradient(90deg, rgba(129,140,248,0.16) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          transform: 'perspective(520px) rotateX(64deg)',
          transformOrigin: 'bottom',
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center px-8">
        {/* emblem + orbiting chips */}
        <div className="relative flex items-center justify-center" style={{ width: 300, height: 230 }}>
          {[168, 224].map((d, i) => (
            <div
              key={d}
              aria-hidden="true"
              className="splash-ring"
              style={{
                position: 'absolute',
                width: d,
                height: d,
                borderRadius: '50%',
                border: `1px solid rgba(167,139,250,${i === 0 ? 0.35 : 0.16})`,
                animationDelay: `${0.15 + i * 0.12}s`,
              }}
            />
          ))}

          <BrandEmblem size={118} variant="splash" />

          {CHIPS.map(({ icon: Icon, label, x, y, delay, color }) => (
            <div
              key={label}
              aria-hidden="true"
              className="splash-chip absolute left-1/2 top-1/2 flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold text-white"
              style={{
                '--chip-x': x,
                '--chip-y': y,
                animationDelay: delay,
                background: 'rgba(255,255,255,0.09)',
                border: '1px solid rgba(255,255,255,0.18)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 10px 24px rgba(2,6,23,0.45)',
              }}
            >
              <Icon style={{ color, fontSize: 15 }} />
              {label}
            </div>
          ))}
        </div>

        <h1
          className="splash-rise mt-2 text-center font-black tracking-tight text-white"
          style={{
            fontFamily: "'Inter', sans-serif",
            fontSize: 'clamp(1.9rem, 7vw, 3rem)',
            lineHeight: 1.1,
            animationDelay: '0.38s',
          }}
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

        <p
          className="splash-rise mt-2 text-center text-[15px] font-medium tracking-wide"
          style={{ color: 'rgba(196,181,253,0.92)', animationDelay: '0.55s' }}
        >
          সদস্য · ঋণ · কিস্তি — সব হিসাব এক জায়গায়
        </p>

        <div
          aria-hidden="true"
          className="mt-8 overflow-hidden rounded-full"
          style={{ width: 208, height: 4, background: 'rgba(129,140,248,0.18)' }}
        >
          <div
            className="splash-bar-fill h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, #6366f1, #a855f7, #10b981, #f59e0b)',
              backgroundSize: '200% 100%',
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default SplashScreen
