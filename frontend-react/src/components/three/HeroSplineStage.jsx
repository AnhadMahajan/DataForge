import { Suspense, lazy, useState } from 'react';
import WebGLErrorBoundary from '../ui/WebGLErrorBoundary';

const Spline = lazy(() => import('@splinetool/react-spline'));
const SCENE_URL = import.meta.env.VITE_SPLINE_SCENE_URL || '/scenes/hero.splinecode';

export default function HeroSplineStage({ onReady }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '520px',
        borderRadius: '18px',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.08), #07080d 72%)',
      }}
    >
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
          Initializing 3D Spline stage...
        </div>
      )}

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
              transition: 'opacity 500ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </Suspense>
      </WebGLErrorBoundary>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          boxShadow: 'inset 0 0 80px 28px #07080d',
          borderRadius: 'inherit',
        }}
      />
    </div>
  );
}
