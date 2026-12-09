import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import WebGLErrorBoundary from './ui/WebGLErrorBoundary';

const SignatureScene = lazy(() => import('./SignatureScene'));

export default function SignatureDisplay({ mode = 'profile', still, fallback, action }) {
  const host = useRef(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setLoaded(true);
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);

  const input = useRef({ x: 0, y: 0 });
  const wake = useRef(null);
  function inspect(x, y) {
    input.current = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    host.current.setAttribute('aria-valuenow', String(Math.round((input.current.x + 1) * 50)));
    wake.current?.();
  }
  function point(event) {
    if (event.pointerType !== 'mouse' && !event.buttons) return;
    const rect = event.currentTarget.getBoundingClientRect();
    inspect((event.clientX - rect.left) / rect.width * 2 - 1, (event.clientY - rect.top) / rect.height * 2 - 1);
  }
  function key(event) {
    const moves = { ArrowLeft: -.10, ArrowDown: -.10, ArrowRight: .10, ArrowUp: .10 };
    if (!(event.key in moves) && !['Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    inspect(event.key === 'Home' ? -1 : event.key === 'End' ? 1 : input.current.x + moves[event.key], 0);
  }
  return <div ref={host} className="workbench-control"
    role="slider" tabIndex={0} aria-label={action} aria-valuemin={0} aria-valuemax={100}
    aria-valuenow={Math.round((input.current.x + 1) * 50)} onKeyDown={key}
    onPointerDown={point} onPointerMove={point} onPointerLeave={() => inspect(input.current.x, 0)}>
    {still || !loaded ? fallback : <WebGLErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <SignatureScene mode={mode} active={visible} input={input} wake={wake} poster={fallback} />
      </Suspense>
    </WebGLErrorBoundary>}
  </div>;
}
