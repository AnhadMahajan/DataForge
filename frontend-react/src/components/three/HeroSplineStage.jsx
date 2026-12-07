import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import WebGLErrorBoundary from '../ui/WebGLErrorBoundary';

const Spline = lazy(() => import('@splinetool/react-spline'));
const SCENE_URL = import.meta.env.VITE_SPLINE_SCENE_URL || '/scenes/particle-sphere.splinecode';

export default function HeroSplineStage({ onReady }) {
  const [loaded, setLoaded] = useState(false);
  const stageRef = useRef(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const onMove = (e) => {
      const rx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ry = (e.clientY / window.innerHeight - 0.5) * 10;
      el.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '540px',
        overflow: 'visible',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '8% 6%',
          borderRadius: '50%',
          background:
            'radial-gradient(circle at 52% 52%, rgba(16, 185, 129, 0.22) 0%, rgba(6, 182, 212, 0.1) 38%, transparent 70%)',
          filter: 'blur(36px)',
          pointerEvents: 'none',
        }}
      />

      <svg
        aria-hidden="true"
        viewBox="0 0 500 500"
        style={{
          position: 'absolute',
          inset: '4%',
          width: '92%',
          height: '92%',
          pointerEvents: 'none',
          opacity: 0.7,
        }}
      >
        <circle
          cx="250"
          cy="250"
          r="210"
          fill="none"
          stroke="rgba(16, 185, 129, 0.18)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
        <circle
          cx="250"
          cy="250"
          r="158"
          fill="none"
          stroke="rgba(238, 240, 245, 0.08)"
          strokeWidth="1"
        />
        <ellipse
          cx="250"
          cy="250"
          rx="230"
          ry="74"
          transform="rotate(-22 250 250)"
          fill="none"
          stroke="rgba(6, 182, 212, 0.18)"
          strokeWidth="1"
        />
      </svg>

      {!loaded && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            color: 'var(--text-muted)',
            zIndex: 1,
            pointerEvents: 'none',
          }}
        >
          Synthesizing latent sphere...
        </div>
      )}

      <div
        ref={stageRef}
        style={{
          width: '100%',
          height: '100%',
          transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          WebkitMaskImage:
            'radial-gradient(ellipse 76% 76% at 50% 50%, #000 52%, transparent 98%)',
          maskImage: 'radial-gradient(ellipse 76% 76% at 50% 50%, #000 52%, transparent 98%)',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: 'translate(-5%, -10%) scale(1.16)',
            filter: 'drop-shadow(0 0 24px rgba(16, 185, 129, 0.25))',
          }}
        >
          <WebGLErrorBoundary>
            <Suspense fallback={null}>
              <Spline
                scene={SCENE_URL}
                onLoad={(app) => {
                  setLoaded(true);
                  onReady?.(app);
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  opacity: loaded ? 1 : 0,
                  transition: 'opacity 600ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </Suspense>
          </WebGLErrorBoundary>
        </div>
      </div>

      <div className="hero-float-chip hero-float-chip-top">
        <span className="telemetry-dot" />
        <span>Φ(Z) · L·Lᵀ COPULA</span>
      </div>
      <div className="hero-float-chip hero-float-chip-bottom">
        <span style={{ color: '#06b6d4' }}>DCR 0.94</span>
        <span>·</span>
        <span>KS p = 0.74</span>
      </div>
    </div>
  );
}
