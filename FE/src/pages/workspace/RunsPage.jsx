import { DeskHeader } from '../../components/DeskInstrument';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DistributionReview from '../synthesizer/DistributionReview';
import { Star } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { date, number, PAGE_SIZE, Pager, RequestStatus, useWorkspaceRequest } from './workspaceData';

function cell(value) {
  if (value == null) return '—';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function JobPreview({ id, onClose }) {
  const request = useWorkspaceRequest('/synthesis/jobs/' + encodeURIComponent(id) + '?view=preview');
  const job = request.data?.data;
  return <section className="ledger-detail" aria-label="Run details">
    <div className="ledger-heading"><h2>{job?.name || 'Run details'}</h2><button onClick={onClose}>Close preview</button></div>
    <RequestStatus request={request} label="run preview" />
    {job && <>
      <dl className="ledger-facts">{[['Generator', job.algorithm], ['Seed', job.seed], ['Rows', number(job.rowCount)], ['Target', job.targetColumn], ['Status', job.status]].map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v ?? '—'}</dd></div>)}</dl>
      {job.resultPreview?.length ? <div className="ledger-scroll" tabIndex={0} aria-label="Scroll the row preview"><table>
        <caption>Generated rows · first {job.resultPreview.length}</caption>
        <thead><tr>{job.headers.map((h,i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{job.resultPreview.map((row,i) => <tr key={i}>{row.map((v,j) => <td key={j}>{cell(v)}</td>)}</tr>)}</tbody>
      </table></div> : <p>This run has no saved preview.</p>}
      <DistributionReview fidelity={job.fidelity} />
      {job.status === 'completed' && <Link className="ledger-action" to={'/exports?jobId=' + encodeURIComponent(job._id)}>Export this run</Link>}
    </>}
  </section>;
}

export default function RunsPage() {
  const [page, setPage] = useState(1);
  const [starred, setStarred] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useSearchParams();
  const selected = search.get('jobId');
  const request = useWorkspaceRequest('/synthesis/jobs?view=summary&limit=' + PAGE_SIZE + '&page=' + page + (starred ? '&starred=true' : ''));
  const jobs = request.data?.data ?? [];
  async function toggle(job) {
    setSaving(true);
    setError('');
    try {
      await apiRequest('/synthesis/jobs/' + encodeURIComponent(job._id), { method: 'PATCH', body: JSON.stringify({ starred: !job.starred }) });
      if (starred && jobs.length === 1 && page > 1) setPage(page - 1);
      else request.reload();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return <section className="work-ledger desk-page">
    <DeskHeader instrument="chronograph" title="Run history" description="Reopen generated rows, star a run, or send a completed batch to the export desk." />
    <div className={selected ? 'ledger-spread with-detail' : 'ledger-spread'}>
      <div className="ledger-index">
      <div className="ledger-heading"><div role="group" aria-label="Filter runs">
      {[['All runs',false],['Starred',true]].map(([label,value]) => <button key={label} disabled={saving} aria-pressed={starred === value}
        onClick={() => { setStarred(value); setPage(1); }}>{label}</button>)}</div>
      <Link to="/synthesizer">New run ↗</Link>
    </div>
    {error && <p role="alert">{error}</p>}
    <RequestStatus request={request} label="runs" />
    {request.data && (jobs.length ? <div className="ledger-scroll"><table>
      <thead><tr>{['Run', 'Generator', 'Rows', 'Created', 'Status', 'Star'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{jobs.map(job => <tr key={job._id}><td><button className="ledger-text" aria-expanded={selected === job._id} onClick={() => setSearch({ jobId: job._id })}>{job.name}</button></td>
        <td>{job.algorithm}</td><td>{number(job.rowCount)}</td><td>{date(job.createdAt)}</td><td>{job.status}</td><td><button disabled={saving} aria-pressed={Boolean(job.starred)} aria-label={'Star ' + job.name} onClick={() => toggle(job)}><Star size={16} fill={job.starred ? 'currentColor' : 'none'}/></button></td></tr>)}</tbody>
    </table></div> : <p className="ledger-notice">{starred ? 'Star a run in All runs to find it here.' : 'Your first saved synthesis run will appear here.'}</p>)}
    <Pager page={page} pages={request.data?.pages ?? 0} setPage={setPage}/>
      </div>
    {selected && <JobPreview id={selected} onClose={() => setSearch({})}/>}
    </div>
  </section>;
}
