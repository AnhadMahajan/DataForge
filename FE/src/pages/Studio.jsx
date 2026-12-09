import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowDown } from 'lucide-react';
import WebGLErrorBoundary from '../components/ui/WebGLErrorBoundary';
import './engine.css';
import EvidenceRoom from './EvidenceRoom';
import { OpeningSection, ClosingSection } from './StudioBookends';
const EngineScene=lazy(()=>import('../components/EngineScene'));
const chapters=[
  {name:'Intake',title:'What survives synthesis?',body:'Each row carries a pattern. Follow one dataset through the Holdout Engine.',at:0},
  {name:'Split',title:'Keep the evidence apart.',body:'The selector lifts three marked rows into the amber chamber. They stay out of training.',at:.18},
  {name:'Synthesis',title:'Form a second sample.',body:'The training rows advance through the dies. A new set emerges with similar structure and different values.',at:.42},
  {name:'Inspection',title:'Read between the rows.',body:'The carriage traces the new surface. In the lab, distribution distances and duplicate counts reveal where generated records differ.',at:.68},
  {name:'Holdout',title:'Return to the original.',body:'Two models meet the same held-out rows. Compare their predictions in your own experiment.',at:.84}
];
export default function Studio(){
  const [still,setStill]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    const pref=window.matchMedia('(prefers-reduced-motion: reduce)');
    const change=()=>setStill(pref.matches);
    pref.addEventListener('change',change);
    return ()=>pref.removeEventListener('change',change);
  },[]);
  return <><OpeningSection still={still} onToggleMotion={()=>setStill(value=>!value)}/><HoldoutTour still={still} setStill={setStill}/><EvidenceRoom still={still}/><ClosingSection/></>;
}
function HoldoutTour({still,setStill}){
  const rail=useRef(null),[progress,setProgress]=useState(0),[compare,setCompare]=useState(null);
  const [engineNearby,setEngineNearby]=useState(false);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setEngineNearby(entry.isIntersecting),{rootMargin:'180px'});
    observer.observe(rail.current);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!engineNearby) return;
    let frame=0;
    const update=()=>{frame=0;const rect=rail.current.getBoundingClientRect();setProgress(Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-window.innerHeight))))};
    const queue=()=>{if(!frame)frame=requestAnimationFrame(update)};
    window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',queue);update();
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',queue);window.removeEventListener('resize',queue)};
  },[engineNearby]);
  const index=chapters.reduce((n,c,i)=>progress+.0005>=c.at?i:n,0),c=chapters[index];
  useEffect(()=>setCompare(null),[index]);
  function jump(i){const rect=rail.current.getBoundingClientRect();window.scrollTo({top:window.scrollY+rect.top+(rect.height-window.innerHeight)*(chapters[i].at+.002),behavior:'instant'})}
  const poster=<img className="engine-poster" src={'/engine/chapter-'+(index+1)+'.webp'} alt={c.body}/>;
  return <div ref={rail} className="engine-rail" id="holdout-engine"><section className="engine-stage" aria-label="The Holdout Engine">
    <header className="engine-meta"><span><b/> DataForge / The Holdout Engine</span><button aria-pressed={still} onClick={()=>setStill(!still)}>{still?'Enable 3D motion':'Use still frames'}</button></header>
    <div className="engine-visual" aria-label={c.name+' mechanism'}>{still||!engineNearby?poster:<WebGLErrorBoundary fallback={poster}><Suspense fallback={poster}><EngineScene progress={progress} compare={compare}/></Suspense></WebGLErrorBoundary>}</div>
    <article className="engine-caption" key={index}><small>PLATE 0{index+1} / {c.name.toUpperCase()}</small><h2>{c.title}</h2><p>{c.body}</p>
    {index===3&&!still&&<label>Inspection carriage<input type="range" min="0" max="1" step=".01" value={compare??Math.min(1,Math.max(0,(120*progress-80)/18))} onChange={e=>setCompare(Number(e.target.value))}/></label>}
    {index===4?<Link className="engine-action" to="/synthesizer?mode=benchmark">Run your own benchmark <ArrowRight size={16}/></Link>:<button className="engine-next" onClick={()=>jump(index+1)}><ArrowDown size={15}/> {index===0?'Follow the dataset':'Continue to '+chapters[index+1].name.toLowerCase()}</button>}</article>
    <div className="engine-travel" aria-hidden="true"><i style={{transform:`scaleX(${progress})`}}/></div>
    <nav className="engine-nav" aria-label="Engine chapters">{chapters.map((ch,i)=><button key={ch.name} aria-current={i===index?'step':undefined} onClick={()=>jump(i)}><span>0{i+1}</span>{ch.name}</button>)}</nav>
  </section></div>
}
