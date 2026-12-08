import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { triggerBlobDownload } from '../exports/downloadHelper';
import { number, PAGE_SIZE, Pager, RequestStatus, useWorkspaceRequest } from './workspaceData';

function DatasetPicker({ current, onPick, baseline }) {
  const [page, setPage] = useState(1);
  const request = useWorkspaceRequest('/datasets?view=names&limit=' + PAGE_SIZE + '&page=' + page);
  return <section className="ledger-detail">
    <h2>{current ? 'Choose a baseline' : 'Choose a dataset'}</h2>
    <RequestStatus request={request} label="datasets"/>
    {request.data && <><div className="ledger-tools">{request.data.data.filter(d => d._id !== current).map(d =>
      <button key={d._id} aria-pressed={baseline === d._id} onClick={() => onPick(d._id)}>{d.name}</button>)}</div>
      {request.data.total <= (current ? 1 : 0) && <p>Upload {current ? 'another dataset to compare versions' : 'a dataset to inspect its columns'}. <Link to="/datasets">Dataset library ↗</Link></p>}
      <Pager page={page} pages={request.data.pages} setPage={setPage}/></>}
  </section>;
}

function ColumnReview({ report }) {
  const [issuesOnly, setIssuesOnly] = useState(false);
  const { dataset, baseline, columns } = report;
  const affected = columns.filter(c => c.issues.length);
  const visible = issuesOnly ? affected : columns;
  return <section className="ledger-detail">
    <div className="ledger-heading"><h2>{dataset.name}</h2><button onClick={() => triggerBlobDownload(
      JSON.stringify(report,null,2), 'dataset-inspection-' + dataset.id + '.json', 'application/json')}>Download inspection</button></div>
    <p>{number(dataset.rows)} rows · {affected.length} columns flagged{dataset.target ? ' · Target: ' + dataset.target : ''}</p>
    {baseline && <p className="ledger-notice">Compared with <strong>{baseline.name}</strong> ({number(baseline.rows)} rows).
      Differences show current minus baseline. Missingness is in percentage points; means use each column’s original units.</p>}
    <label><input type="checkbox" checked={issuesOnly} onChange={e => setIssuesOnly(e.target.checked)}/> Only show columns with quality findings</label>
    {visible.length ? <div className="ledger-scroll" tabIndex={0} aria-label="Dataset inspection results"><table>
      <thead><tr>{['Column','Type','Missing rows','Distinct values','Quality findings',...(baseline ? ['Schema change','Missingness Δ','Mean Δ'] : [])]
        .map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
      <tbody>{visible.map(c => <tr key={c.name}><th scope="row">{c.name}</th><td>{c.type ?? '—'}</td>
        <td>{number(c.missing)}</td><td>{number(c.unique)}</td><td>{c.issues.join(' · ') || '—'}</td>
        {baseline && <><td>{c.change === 'Type changed' ? c.previousType + ' → ' + c.type : c.change}</td>
          <td>{number(c.missingDeltaPoints)}</td><td>{number(c.meanDelta)}</td></>}</tr>)}</tbody></table></div> :
      <p>No columns match this filter.</p>}
  </section>;
}

export default function InspectionPage() {
  const [params,setParams] = useSearchParams();
  const id = params.get('datasetId'), baseline = params.get('baseline');
  const [choosing,setChoosing] = useState(false);
  const request = useWorkspaceRequest(id ? '/datasets/' + encodeURIComponent(id) + '/inspection' +
    (baseline ? '?baseline=' + encodeURIComponent(baseline) : '') : null);
  return <section className="work-ledger">
    <header><h1>Dataset inspection</h1><p>Check the source table before training. Compare a second upload to see which columns and values changed.</p></header>
    <div className="ledger-tools"><Link to="/datasets">Dataset library</Link>
      {id && <><button onClick={() => { setParams({}); setChoosing(false); }}>Change dataset</button>
        <button aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>{choosing ? 'Close baseline picker' : 'Choose comparison baseline'}</button></>}
      {baseline && <button onClick={() => { setParams({datasetId:id}); setChoosing(false); }}>Clear comparison</button>}</div>
    {(!id || choosing) && <DatasetPicker current={id} baseline={baseline} onPick={picked => {
      setParams(id ? { datasetId:id, baseline:picked } : { datasetId:picked }); setChoosing(false);
    }}/>}
    <RequestStatus request={request} label="column profiles"/>
    {request.data && <ColumnReview report={request.data.data}/>}
  </section>;
}
