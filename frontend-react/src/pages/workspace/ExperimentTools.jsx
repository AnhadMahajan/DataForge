import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { number } from './workspaceData';

export function ExperimentTools({ report }) {
  const p=report.provenance;
  const choices=['copula','kde','gaussian_jitter','smote'].filter(g=>g!==p.algorithm && (g!=='smote'||p.taskType==='classification'));
  const [generator,setGenerator]=useState(choices[0]), [busy,setBusy]=useState(''), [error,setError]=useState('');
  const navigate=useNavigate();
  async function submit(recipe) {
    setError(''); setBusy(recipe?'recipe':'compare');
    try {
      const response=await apiRequest(recipe?'/evaluation/recipes':'/evaluation/tstr',{
        method:'POST', body:JSON.stringify(recipe?{reportId:report._id}:{referenceReportId:report._id,algorithm:generator})
      });
      navigate(recipe?'/recipes?recipeId='+response.data._id:'/reports?reportId='+report._id+'&compareId='+response.data.reportId);
    } catch(e) { setError(e.message); } finally { setBusy(''); }
  }
  return <section className="ledger-detail"><h3>Controlled comparison</h3><p>Keep this {p.algorithm} run as the reference. The second generator uses its default parameters and the same dataset, estimator, row count and split seeds.</p>
    <div className="ledger-tools"><label>Second generator <select disabled={!!busy} value={generator} onChange={e=>setGenerator(e.target.value)}>{choices.map(g=><option key={g}>{g}</option>)}</select></label>
    <button disabled={!!busy} onClick={()=>submit(false)}>{busy==='compare'?'Running comparison…':'Run comparison'}</button>
    <button disabled={!!busy} onClick={()=>submit(true)}>{busy==='recipe'?'Saving…':'Save settings as recipe'}</button></div>
    {report.referenceReportId && <Link to={'/reports?reportId='+report.referenceReportId+'&compareId='+report._id}>Reopen matched comparison ↗</Link>}
    {error && <p role="alert">{error}</p>}</section>;
}

export function MatchedSplits({ first,second }) {
  if (String(second.referenceReportId)!==first._id) return null;
  const a=first.tstrBenchmark, b=second.tstrBenchmark;
  const regression=a.taskType==='regression';
  const real=regression?'baselineR2':'baselineF1', generated=regression?'syntheticR2':'syntheticF1';
  const other=new Map(b.summaryStats.perRun.map(r=>[r.seed,r]));
  const label=r=>r.provenance.algorithm+(r.provenance.algorithm==='smote'?' (real + generated)':' (generated)');
  return <section className="ledger-detail"><h3>Matched splits · {regression?'R²':'macro F1'}</h3>
    <div className="ledger-scroll"><table><thead><tr><th>Seed</th><th>Real baseline</th><th>{label(first)}</th><th>{label(second)}</th><th>Second − first</th></tr></thead>
    <tbody>{a.summaryStats.perRun.map(r=><tr key={r.seed}><th>{r.seed}</th><td>{number(r[real])}</td><td>{number(r[generated])}</td>
      <td>{number(other.get(r.seed)?.[generated])}</td><td>{number(other.get(r.seed)?.[generated]-r[generated])}</td></tr>)}</tbody></table></div></section>;
}

export function FailureBreakdown({ report }) {
  const b=report.tstrBenchmark;
  if (!b?.baseline || !b.synthetic) return null;
  const arms=[['Real',b.baseline],[b.benchmarkMode==='AUGMENTED_TRTR'?'Real + generated':'Generated',b.synthetic]];
  const regression=b.taskType==='regression';
  return <section className="ledger-detail"><h3>Prediction errors · {report.title}</h3>
    <p>First holdout split{report.provenance?.seed != null ? ' · seed '+report.provenance.seed : ''}</p>
    {regression && !Number.isFinite(b.baseline.p90AbsoluteError) ? <p>Error percentiles were not recorded for this report.</p> :
      <div className="ledger-scroll"><table><thead><tr>{(regression?['Training arm','Median absolute error','90th percentile absolute error']:['Training arm','Actual class','Holdout cases','Missed cases','Recall']).map(k=><th key={k}>{k}</th>)}</tr></thead>
      <tbody>{arms.map(([name,arm])=>regression?<tr key={name}><th>{name}</th><td>{number(arm.medianAbsoluteError)}</td><td>{number(arm.p90AbsoluteError)}</td></tr>:
        arm.confusionMatrix?.map((row,i)=>{const cases=row.reduce((sum,n)=>sum+n,0);return <tr key={name+i}><th>{name}</th><td>{String(b.classes?.[i]??i)}</td><td>{cases}</td>
          <td>{cases-row[i]}</td><td>{cases?number(100*row[i]/cases)+'%':'—'}</td></tr>;}))}</tbody></table></div>}
  </section>;
}
