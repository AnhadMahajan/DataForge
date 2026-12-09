import { DeskHeader } from '../../components/DeskInstrument';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { triggerBlobDownload } from '../exports/downloadHelper';
import { ExperimentTools, FailureBreakdown, MatchedSplits } from './ExperimentTools';
import { date, number, PAGE_SIZE, Pager, RequestStatus, useWorkspaceRequest } from './workspaceData';

function measurements(report) {
  const b = report.tstrBenchmark ?? {};
  const f = report.fidelity ?? {};
  const p = report.provenance ?? {};
  const fields = {
    'Evidence': report.scientificValidity === 'EXPLORATORY_HOLDOUT' ? 'Exploratory holdout' : 'Legacy · unverified',
    'Target': report.targetColumn,
    'Task': b.taskType,
    'Estimator': (report.modelType ?? b.modelType) === 'decision_tree' ? 'Decision tree' : (report.modelType ?? b.modelType),
    'Generator': p.algorithm,
    'Benchmark': b.benchmarkMode,
    'Evaluated runs': b.runs ?? report.runs,
    'Split seeds': p.seeds?.join(', '),
    'Real training rows · first split': number(b.realTrainSampleCount),
    'Holdout rows · first split': number(b.testSampleCount),
  };
  const metrics = b.taskType === 'regression'
    ? [['R²','baselineR2','syntheticR2'],['RMSE','baselineRmse','syntheticRmse'],['MAE','baselineMae','syntheticMae']]
    : [['Macro F1','baselineF1','syntheticF1'],['Accuracy','baselineAccuracy','syntheticAccuracy']];
  for (const [label,real,synthetic] of metrics) {
    fields[label + ' · real baseline'] = number(b[real]);
    fields[label + ' · generated training arm'] = number(b[synthetic]);
  }
  fields['Mean Wasserstein distance'] = number(f.wassersteinMean);
  fields['Exact duplicate rows'] = number(f.exactDuplicateCount);
  return fields;
}

function comparisonNotes(a, b) {
  const left = a.provenance ?? {}, right = b.provenance ?? {};
  const notes = [];
  if (a.modelType !== b.modelType) notes.push('Benchmark estimators differ.');
  if (!left.datasetHash || !right.datasetHash) notes.push('A dataset fingerprint is missing.');
  else if (left.datasetHash !== right.datasetHash) notes.push('Dataset fingerprints differ.');
  if (a.targetColumn !== b.targetColumn || a.tstrBenchmark?.taskType !== b.tstrBenchmark?.taskType) notes.push('Prediction targets or task types differ.');
  if (!Array.isArray(left.testIndices) || !Array.isArray(right.testIndices) || !Array.isArray(left.seeds) || !Array.isArray(right.seeds)) {
    notes.push('Complete split metadata is unavailable.');
  } else if (JSON.stringify(left.testIndices) !== JSON.stringify(right.testIndices) || JSON.stringify(left.seeds) !== JSON.stringify(right.seeds)) {
    notes.push('Primary holdout indices or split seeds differ.');
  }
  if (a.tstrBenchmark?.benchmarkMode !== b.tstrBenchmark?.benchmarkMode) notes.push('Training-arm definitions differ.');
  return notes.length ? notes.join(' ') : 'Both reports record the same dataset fingerprint, target, primary holdout indices and split seeds.';
}

function ReportReader({ id, compareId, onClose, onRemove }) {
  const first = useWorkspaceRequest('/evaluation/reports/' + encodeURIComponent(id));
  const second = useWorkspaceRequest(compareId ? '/evaluation/reports/' + encodeURIComponent(compareId) : null);
  const reports = [first.data?.data, second.data?.data].filter(Boolean);
  const fields = reports.map(measurements);
  const labels = Array.from(new Set(fields.flatMap(Object.keys)));
  return <section className="ledger-detail" aria-label="Report reader">
    <div className="ledger-heading"><h2>{compareId ? 'Report comparison' : 'Benchmark details'}</h2>
      <div>{compareId && <button onClick={onRemove}>Remove comparison</button>}<button onClick={onClose}>Close</button></div>
    </div>
    <RequestStatus request={first} label="report"/>
    <RequestStatus request={second} label="comparison report"/>
    {reports.length === 2 && <p className="ledger-notice">{comparisonNotes(...reports)}</p>}
    {reports.length === 2 && <MatchedSplits first={reports[0]} second={reports[1]}/>}
    {!compareId && reports[0]?.provenance?.version === 2 && reports[0].datasetId &&
      <ExperimentTools key={reports[0]._id} report={reports[0]}/>}
    {first.data && <div className="ledger-scroll" tabIndex={0} aria-label="Benchmark measurements"><table>
      <thead><tr><th scope="col">Measurement</th>{reports.map(r => <th scope="col" key={r._id}>{r.title}<small>{date(r.createdAt)}</small></th>)}</tr></thead>
      <tbody>{labels.map(label => <tr key={label}><th scope="row">{label}</th>{fields.map((values,i) => <td key={i}>{values[label] ?? '—'}</td>)}</tr>)}</tbody>
    </table></div>}
    {reports.map(r => <FailureBreakdown key={r._id} report={r}/>)}
    {reports.map(r => {
      const gains = r.provenance?.firstSplitImportance;
      if (!gains) return null;
      const synthetic = new Map(gains.generated.map(f => [f.column, f.share]));
      return <section key={r._id} className="ledger-detail"><h3>Tree feature importance · {r.title}</h3>
        <p>Share of training impurity reduction on the first split. Encoded features are grouped by source column. A tree without splits has zero shares.</p>
        <div className="ledger-scroll"><table><thead><tr><th>Column</th><th>Real training arm</th><th>Generated training arm</th></tr></thead>
        <tbody>{gains.baseline.map(f => <tr key={f.column}><th scope="row">{f.column}</th><td>{number(100*f.share)}%</td><td>{number(100*synthetic.get(f.column))}%</td></tr>)}</tbody></table></div></section>;
    })}
    {reports.map((r,i) => <div className="ledger-tools" key={r._id}>
      <button onClick={() => triggerBlobDownload(JSON.stringify(r,null,2), 'dataforge-report-' + r._id + '.json', 'application/json')}>Download {reports.length > 1 ? (i === 0 ? 'first' : 'second') + ' report' : 'report'} JSON</button>
      {r.synthesisJobId && <Link to={'/runs?jobId=' + encodeURIComponent(r.synthesisJobId)}>Inspect associated run ↗</Link>}
    </div>)}
  </section>;
}

export default function ReportsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useSearchParams();
  const id = search.get('reportId');
  const compareId = search.get('compareId') !== id ? search.get('compareId') : null;
  const request = useWorkspaceRequest('/evaluation/reports?view=summary&limit=' + PAGE_SIZE + '&page=' + page);
  const reports = request.data?.data ?? [];
  return <section className="work-ledger desk-page">
    <DeskHeader instrument="comparator" title="Benchmark reports" description="Compare the real and synthetic training results against the same holdout." />
    <div className={id ? 'ledger-spread with-detail' : 'ledger-spread'}>
      <div className="ledger-index">
      <div className="ledger-heading"><h2>Saved evaluations</h2><Link to="/recipes">Experiment recipes ↗</Link><Link to="/synthesizer?mode=benchmark">Run a benchmark ↗</Link></div>
    <RequestStatus request={request} label="reports"/>
    {request.data && (reports.length ? <div className="ledger-scroll"><table>
      <thead><tr>{['Report','Target','Created','Compare'].map(k => <th scope="col" key={k}>{k}</th>)}</tr></thead>
      <tbody>{reports.map(r => <tr key={r._id}>
        <td><button className="ledger-text" aria-expanded={id === r._id} onClick={() => setSearch({ reportId:r._id })}>{r.title}</button></td>
        <td>{r.targetColumn}</td><td>{date(r.createdAt)}</td>
        <td>{id && r._id !== id ? <button aria-pressed={compareId === r._id} onClick={() => setSearch(compareId === r._id ? { reportId:id } : { reportId:id, compareId:r._id })}>Compare</button>
          : <span>{r._id === id ? 'Selected' : '—'}</span>}</td></tr>)}</tbody>
    </table></div> : <p className="ledger-notice">Run a holdout benchmark in the synthesis lab to save your first report.</p>)}
    <Pager page={page} pages={request.data?.pages ?? 0} setPage={setPage}/>
      </div>
    {id && <ReportReader id={id} compareId={compareId} onClose={() => setSearch({})} onRemove={() => setSearch({reportId:id})}/>}
    </div>
  </section>;
}
