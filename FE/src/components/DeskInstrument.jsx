import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import WebGLErrorBoundary from './ui/WebGLErrorBoundary';
import './desk.css';

const Stage = lazy(() => import('./DeskScene'));
const names = {
  vault:'Access iris', spindle:'Sampling spindle', atlas:'Column scanner',
  chronograph:'Run chronograph', comparator:'Distribution comparator', feed:'Record feeder'
};

export default function DeskInstrument({ instrument }) {
  const host = useRef(null);
  const aim = useRef({x:0,y:0});
  const [seen,setSeen] = useState(false);
  const [visible,setVisible] = useState(false);
  const [foreground,setForeground] = useState(!document.hidden);
  const [ready,setReady] = useState(false);
  const [motion,setMotion] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setSeen(true);
    });
    observer.observe(host.current);
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setMotion(!preference.matches);
    const syncTab = () => setForeground(!document.hidden);
    preference.addEventListener('change',syncMotion);
    document.addEventListener('visibilitychange',syncTab);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change',syncMotion);
      document.removeEventListener('visibilitychange',syncTab);
    };
  }, []);
  function track(e) {
    const box = host.current.getBoundingClientRect();
    aim.current = {x:2*(e.clientX-box.left)/box.width-1,y:2*(e.clientY-box.top)/box.height-1};
  }
  const poster = <img src={'/instruments/desk-'+instrument+'.webp'} alt="" />;
  return <figure className="desk-instrument" ref={host} onPointerMove={track}
    onPointerLeave={()=>{aim.current={x:0,y:0};}}>
    <div className="desk-optics" aria-hidden="true">
      {!ready && poster}
      {seen && (motion || ready) && <WebGLErrorBoundary fallback={poster}>
        <Suspense fallback={null}><Stage instrument={instrument} aim={aim}
          playing={motion && visible && foreground} onReady={setReady}/></Suspense>
      </WebGLErrorBoundary>}
    </div>
    <figcaption><span>{names[instrument]}</span>
      <button type="button" aria-label={motion?'Pause model animation':'Play model animation'}
        onClick={()=>setMotion(!motion)}>{motion?<Pause size={14}/>:<Play size={14}/>}</button>
    </figcaption>
  </figure>;
}

export function DeskHeader({instrument, title, description, children}) {
  return <header className="desk-header">
    <div className="desk-intro"><h1>{title}</h1><p>{description}</p>{children}</div>
    <DeskInstrument instrument={instrument}/>
  </header>;
}
