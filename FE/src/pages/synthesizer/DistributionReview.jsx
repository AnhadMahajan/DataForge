import './synthesizer.css';
import { useState } from 'react';

export default function DistributionReview({ fidelity, benchmark }) {
  const [selected,setSelected] = useState('');
  const columns=fidelity?.columnMetrics?.filter(c=>c.distribution?.length) ?? [];
  if (!columns.length) return null;
  const column=columns.find(c=>c.column===selected) ?? columns[0];
  const pct=v=>(v*100).toLocaleString(undefined,{maximumFractionDigits:1})+'%';
  return <section className="synth-panel"><div className="synth-panel-title"><h2>Distribution review</h2></div>
    <label className="synth-field">Inspect a column<select className="synth-select" value={column.column} onChange={e=>setSelected(e.target.value)}>
      {columns.map(c=><option key={c.column}>{c.column}</option>)}</select></label>
    <p>Share of rows in each {column.dataType==='numeric'?'value range':'category'}.
      {benchmark?' Source counts use training rows from the first split.':' Source counts use the uploaded table.'}</p>
    <table className="synth-table distribution-bars"><thead><tr><th>Value</th><th>Source</th><th>Generated</th></tr></thead>
      <tbody>{column.distribution.map((bin,i)=><tr key={i}><th scope="row">{bin.label}</th>{['source','generated'].map(key=>
        <td key={key}>{pct(bin[key])}<i aria-hidden="true" className={key} style={{width:pct(Math.min(1,bin[key]))}}/></td>)}</tr>)}</tbody></table>
  </section>;
}
