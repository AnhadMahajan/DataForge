import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import SignatureDisplay from '../components/SignatureDisplay';
import './evidence.css';

const source = Array.from({ length: 72 }, (_, i) => [
  Math.round(42 + 17 * Math.sin(i * 1.72) + 10 * Math.cos(i * 2.4)),
  Math.round(38 + 13 * Math.sin(i * 1.72) + 10 * Math.sin(i * 3.12))
]);
const stations = [
  { name:'Profile', title:'Read the grain.', body:'Bring a CSV or JSON table. Inspect the shape of each column, see where values are missing, and choose the target you want to predict.', file:'matrix', caption:'Column density scanner', inspect:'Sweep the scanner', route:'/datasets', action:'Open dataset library' },
  { name:'Generate', title:'Cast another sample.', body:'Choose a generator and a seed. The lab isolates a real holdout before learning the training distribution, then compares the utility of the generated rows.', file:'distribution', caption:'Split-path sampler', inspect:'Slide the sampling die', route:'/synthesizer', action:'Enter synthesis lab' },
  { name:'Export', title:'Take the rows with you.', body:'Use the job ID from your experiment to export its generated records. Choose a delimited table, JSON records, or a PostgreSQL script.', file:'holdout', caption:'Record register', inspect:'Fan out the record sheets', route:'/exports', action:'Open export desk' }
];

function SignalPlot({shift}) {
  const projectX = x => 45 + 5.25 * x;
  const projectY = y => 296 - 3.7 * y;
  return <svg className="signal-plot" viewBox="0 0 620 340" role="img" aria-label={'Illustrative paired samples with a horizontal shift of '+shift+' units'}>
    {Array.from({length:6},(_,i)=><g key={i}><line x1={projectX(i*20)} x2={projectX(i*20)} y1="20" y2="296" /><text x={projectX(i*20)} y="317" textAnchor="middle">{i*20}</text></g>)}
    {[0,20,40,60].map(y=><g key={y}><line x1="45" x2="571" y1={projectY(y)} y2={projectY(y)}/><text x="32" y={projectY(y)+3} textAnchor="end">{y}</text></g>)}
    {source.map(([x,y],i)=><g key={i}><path d={`M${projectX(x)} ${projectY(y)}h${shift*5.25}`} stroke="#a1aba0" opacity=".6"/><circle cx={projectX(x)} cy={projectY(y)} r="3.5" fill="#384c45"/><circle cx={projectX(x+shift)} cy={projectY(y)} r="4.7" fill="none" stroke="#a63c16" strokeWidth="1.5"/></g>)}
    <text x="307" y="336" textAnchor="middle">FEATURE X</text>
  </svg>;
}

function InstrumentView({ item, still }) {
  const illustration = (
    <img src={'/instruments/' + item.name.toLowerCase() + '.webp'} alt="" loading="lazy" />
  );

  return (
    <figure className="instrument-view">
      <div className="instrument-viewport">
        {still ? illustration : (
          <SignatureDisplay action={item.inspect} mode={item.name.toLowerCase()} still={still} fallback={illustration} />
        )}
      </div>
      <figcaption>{item.caption}{!still && <small>{item.inspect} · Move, swipe or use arrow keys</small>}</figcaption>
    </figure>
  );
}

export default function EvidenceRoom({ still }){
  const [shift,setShift]=useState(12),[station,setStation]=useState(0);
  const item=stations[station];
  // Equal-weight samples translated by a constant have W1 equal to that translation's magnitude.
  const duplicateCount=source.filter(([x,y])=>source.some(([a,b])=>a===x+shift&&b===y)).length;
  return <>
    <section className="evidence-room" id="evidence-room" aria-labelledby="evidence-heading">
      <div className="instrument-rule"><span>Measurement room</span><span>Fig. 06</span></div>
      <div className="evidence-lead"><h2 id="evidence-heading">A close copy.<br/><em>How close?</em></h2>
      <p>Two samples can look alike and behave differently. Move the generated rows across one feature to see what a distribution audit can detect.</p></div>
      <div className="signal-console"><div className="signal-screen"><div className="plot-legend"><span>● Source</span><span>○ Generated</span><small>72 paired observations</small></div>
      <SignalPlot shift={shift}/></div>
      <div className="signal-controls"><small>Illustrative experiment</small><h3>Shift the sample</h3><label htmlFor="signal-shift">Feature X offset <strong>{shift>0?'+':''}{shift}</strong></label>
      <input id="signal-shift" type="range" min="-16" max="24" value={shift} onChange={e=>setShift(Number(e.target.value))}/>
      <dl><div><dt>Wasserstein distance · X</dt><dd>{Math.abs(shift)} <small>units</small></dd></div><div><dt>Exact row matches</dt><dd>{duplicateCount} <small>/ 72</small></dd></div></dl>
      <button onClick={()=>setShift(0)}>Align samples <ArrowRight size={15}/></button></div></div>
    </section>
    <section className="station-room" id="instruments" aria-labelledby="station-heading"><div className="instrument-rule"><span>Instrument drawer</span><span>Fig. 07</span></div>
      <div className="station-intro"><h2 id="station-heading">Inside the workbench.</h2><div role="group" aria-label="Explore workspace tools">{stations.map((s,i)=><button key={s.name} aria-pressed={station===i} onClick={()=>setStation(i)}>{s.name}</button>)}</div></div>
      <div className="station-drawer">
        <InstrumentView item={item} still={still} />
        <article key={item.file}><small>Instrument 0{station+1}</small><h3>{item.title}</h3><p>{item.body}</p><Link to={item.route}>{item.action} <ArrowUpRight size={18}/></Link></article>
      </div>
    </section>
  </>;
}
