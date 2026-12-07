import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function IntroCurtain() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (sessionStorage.getItem('df_intro_seen')) return false;
    return true;
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return undefined;

    let frame = 0;
    const start = performance.now();
    const duration = 560;

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setProgress(Math.round(t * 100));
      if (t < 1) {
        frame = requestAnimationFrame(step);
      } else {
        sessionStorage.setItem('df_intro_seen', '1');
        setTimeout(() => setVisible(false), 120);
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 0 }}
          exit={{ y: '-100%', transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: '#05060a',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            borderBottom: '1px solid rgba(16, 185, 129, 0.25)',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '20px',
              fontWeight: 600,
              letterSpacing: '0.12em',
              color: '#eef0f5',
            }}
          >
            DATAFORGE
          </div>
          <div
            style={{
              width: '220px',
              height: '2px',
              background: 'rgba(238, 240, 245, 0.08)',
              overflow: 'hidden',
              borderRadius: '2px',
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                background: '#10b981',
                transition: 'width 40ms linear',
              }}
            />
          </div>
          <div
            className="mono"
            style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '0.06em' }}
          >
            SYNTHESIS ENGINE · {String(progress).padStart(3, '0')}%
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

