import React from 'react'

/**
 * Brand mark (v2) — mature geometric emblem: three ascending bars inside
 * a fine ring, gold hairline sweep. Layered CSS 3D planes (ring / bars /
 * shine at different translateZ depths), slow cinematic assemble on splash,
 * near-still presence on login. Pure CSS/SVG, offline-safe.
 * variant: 'splash' = assemble sequence; 'login' = calm idle.
 */
const BrandEmblem = ({ size = 112, variant = 'login' }) => {
  const isSplash = variant === 'splash'
  const uid = variant

  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size, perspective: 1000, position: 'relative' }}
    >
      {/* soft ground shadow */}
      <div
        style={{
          position: 'absolute',
          left: '16%',
          right: '16%',
          bottom: -size * 0.12,
          height: size * 0.14,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(0,0,0,0.6), transparent 70%)',
          filter: 'blur(8px)',
        }}
      />
      <div
        className={isSplash ? 'mark-assemble' : 'mark-idle'}
        style={{
          width: size,
          height: size,
          position: 'relative',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* dark glass disc */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 34% 26%, rgba(30,48,74,0.95) 0%, rgba(10,18,34,0.98) 55%, rgba(5,10,20,1) 100%)',
            border: '1px solid rgba(148,197,184,0.22)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -18px 34px rgba(0,0,0,0.55), 0 30px 60px rgba(0,0,0,0.55)',
            transform: 'translateZ(0px)',
            overflow: 'hidden',
          }}
        >
          {/* slow light sweep */}
          <div className={isSplash ? 'mark-sweep' : 'mark-sweep-slow'} />
        </div>

        {/* fine rings plane */}
        <svg
          viewBox="0 0 100 100"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            transform: 'translateZ(16px)',
          }}
          fill="none"
        >
          <defs>
            <linearGradient id={`ring-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="55%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#0f766e" />
            </linearGradient>
            <linearGradient id={`gold-${uid}`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="50%" stopColor="#f5d08a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <circle
            cx="50"
            cy="50"
            r="41"
            stroke={`url(#ring-${uid})`}
            strokeWidth="1.6"
            className={isSplash ? 'ring-draw' : undefined}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
          />
          <circle cx="50" cy="50" r="35.5" stroke="rgba(226,232,240,0.14)" strokeWidth="0.8" />
          {/* gold arc accent */}
          <path
            d="M 84 30 A 41 41 0 0 1 90.5 58"
            stroke={`url(#gold-${uid})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            className={isSplash ? 'arc-draw' : undefined}
          />
        </svg>

        {/* ascending bars plane */}
        <svg
          viewBox="0 0 100 100"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            transform: 'translateZ(30px)',
          }}
          fill="none"
        >
          <defs>
            <linearGradient id={`bar-${uid}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#065f46" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
          </defs>
          {[
            { x: 32, y: 56, h: 16, d: '0.85s', o: 0.75 },
            { x: 45.5, y: 46, h: 26, d: '1.0s', o: 0.9 },
            { x: 59, y: 35, h: 37, d: '1.15s', o: 1 },
          ].map((b) => (
            <rect
              key={b.x}
              x={b.x}
              y={b.y}
              width="8.5"
              height={b.h}
              rx="2"
              fill={`url(#bar-${uid})`}
              opacity={b.o}
              className={isSplash ? 'bar-rise' : undefined}
              style={isSplash ? { animationDelay: b.d } : undefined}
            />
          ))}
          {/* baseline */}
          <line x1="27" y1="74.5" x2="73" y2="74.5" stroke="rgba(226,232,240,0.35)" strokeWidth="1" />
          {/* gold trend hairline */}
          <path
            d="M30 60 L47 49 L63 38"
            stroke="#f5d08a"
            strokeWidth="1.6"
            strokeLinecap="round"
            className={isSplash ? 'trend-draw' : undefined}
          />
          <circle cx="63" cy="38" r="2.2" fill="#f5d08a" className={isSplash ? 'dot-in' : undefined} />
        </svg>
      </div>
    </div>
  )
}

export default BrandEmblem
