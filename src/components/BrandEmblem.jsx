import React from 'react'

/**
 * 3D brand emblem: a gold-rimmed coin (৳ + growth sprout) that flips in
 * with real CSS 3D (perspective + rotateY + backface), then gently sways.
 * Pure CSS/SVG — no images, no WebGL, works offline.
 * variant: 'splash' = one entrance flip; 'login' = slow idle sway.
 */
const BrandEmblem = ({ size = 112, variant = 'login' }) => {
  const isSplash = variant === 'splash'

  const coin = {
    width: size,
    height: size,
    transformStyle: 'preserve-3d',
    position: 'relative',
  }
  const face = {
    position: 'absolute',
    inset: 0,
    borderRadius: '50%',
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  }

  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size, perspective: 900, position: 'relative' }}
    >
      {/* soft ground shadow for depth */}
      <div
        style={{
          position: 'absolute',
          left: '12%',
          right: '12%',
          bottom: -size * 0.14,
          height: size * 0.16,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(2,6,23,0.55), transparent 70%)',
          filter: 'blur(6px)',
        }}
      />
      <div style={coin} className={isSplash ? 'emblem-flip' : 'emblem-sway'}>
        {/* ── front face ── */}
        <div
          style={{
            ...face,
            background:
              'radial-gradient(circle at 32% 28%, #fef3c7 0%, #fbbf24 34%, #f59e0b 58%, #b45309 100%)',
            boxShadow:
              'inset 0 0 0 3px rgba(255,251,235,0.75), inset 0 -10px 22px rgba(120,53,15,0.55), inset 0 10px 18px rgba(255,255,255,0.45), 0 22px 44px rgba(245,158,11,0.35)',
          }}
        >
          {/* inner indigo disc — app identity */}
          <div
            style={{
              width: '76%',
              height: '76%',
              borderRadius: '50%',
              background: 'linear-gradient(150deg, #4f46e5 0%, #7c3aed 55%, #312e81 100%)',
              boxShadow:
                'inset 0 2px 8px rgba(255,255,255,0.35), inset 0 -8px 16px rgba(2,6,23,0.5), 0 2px 6px rgba(120,53,15,0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* sprout + taka mark */}
            <svg viewBox="0 0 64 64" width="72%" height="72%" fill="none">
              {/* rising bars */}
              <rect x="14" y="40" width="7" height="12" rx="2" fill="#34d399" opacity="0.85" />
              <rect x="25" y="34" width="7" height="18" rx="2" fill="#10b981" opacity="0.95" />
              <rect x="36" y="27" width="7" height="25" rx="2" fill="#6ee7b7" />
              {/* growth arrow */}
              <path d="M13 38 L28 29 L39 23 L50 14" stroke="#fde68a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M42 13 L51 13 L51 22" stroke="#fde68a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              {/* sprout leaves */}
              <path d="M50 14 C50 8 55 5 59 5 C59 10 56 14 50 14 Z" fill="#34d399" />
              <path d="M50 14 C50 9 46 6 42 6 C42 11 45 14 50 14 Z" fill="#059669" />
            </svg>
            {/* glass shine */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(115deg, rgba(255,255,255,0.35) 0%, transparent 42%)',
                borderRadius: '50%',
              }}
            />
          </div>
          {/* coin edge ticks */}
          <div
            style={{
              position: 'absolute',
              inset: 3,
              borderRadius: '50%',
              border: '2px dashed rgba(120,53,15,0.35)',
            }}
          />
        </div>

        {/* ── back face (seen mid-flip) ── */}
        <div
          style={{
            ...face,
            transform: 'rotateY(180deg)',
            background:
              'radial-gradient(circle at 32% 28%, #fef3c7 0%, #f59e0b 55%, #b45309 100%)',
            boxShadow:
              'inset 0 0 0 3px rgba(255,251,235,0.75), inset 0 -10px 22px rgba(120,53,15,0.55)',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 900,
            fontSize: size * 0.3,
            letterSpacing: 1,
            color: '#78350f',
          }}
        >
          ৳
        </div>
      </div>
    </div>
  )
}

export default BrandEmblem
