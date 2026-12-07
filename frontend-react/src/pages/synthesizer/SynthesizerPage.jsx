import { Suspense, lazy, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getAuthToken } from '../../api/client';
import {
  buildLocalDemoResult,
  fetchDatasetsForLab,
  runTstrBenchmark,
} from './synthesizerService';
import './synthesizer.css';

const Manifold3DViewer = lazy(() => import('./Manifold3DViewer'));

const ALGORITHMS = [
  {
    id: 'copula',
    name: 'Gaussian Copula',
    tag: 'Cholesky',
    desc: 'Preserves non-linear marginal distributions and joint covariance structure via empirical rank CDFs.',
  },
  {
    id: 'kde',
    name: 'Multivariate KDE',
    tag: 'Silverman',
    desc: 'Non-parametric kernel density estimation for arbitrary multi-modal tabular distributions.',
  },
  {
    id: 'smote',
    name: 'SMOTE-NC',
    tag: 'k-NN',
    desc: 'Minority-class boundary interpolation supporting mixed continuous and categorical features.',
  },
];

export default function SynthesizerPage() {
  const [datasets, setDatasets] = useState([]);
  const [datasetId, setDatasetId] = useState('');
  const [targetCol, setTargetCol] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [algorithm, setAlgorithm] = useState('copula');
  const [sampleCount, setSampleCount] = useState(200);
  const [bandwidthMultiplier, setBandwidthMultiplier] = useState(1);
  const [kNeighbors, setKNeighbors] = useState(5);
  const [correlationPreservation, setCorrelationPreservation] = useState(true);

  const [running, setRunning] = useState(false);
  const [modeBadge, setModeBadge] = useState(null);
  const [notice, setNotice] = useState('');
  const [jobResult, setJobResult] = useState(null);
  const [auditResult, setAuditResult] = useState(null);
  const [tstrResult, setTstrResult] = useState(null);

  useEffect(() => {
    if (!getAuthToken()) return;
    fetchDatasetsForLab()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setDatasets(list);
          setDatasetId(list[0]._id || list[0].id || '');
        }
      })
      .catch((error) => setNotice(error.message));
  }, []);

  const handleRunFullPipeline = async () => {
    setRunning(true);
    setNotice('');
    setJobResult(null);
    setAuditResult(null);
    setTstrResult(null);
    setModeBadge(null);
    try {
      if (demoMode) {
        const demo = buildLocalDemoResult(algorithm, sampleCount);
        setJobResult(demo.job);
        setAuditResult(demo.audit);
        setTstrResult(demo.tstr);
        setModeBadge('ILLUSTRATIVE_DEMO');
        setNotice('Illustrative fixture values only. No synthesis, audit, or model evaluation was performed.');
        return;
      }
      if (!getAuthToken()) throw new Error('Sign in to run a benchmark, or explicitly select illustrative demo mode.');
      if (!datasetId || !targetCol) throw new Error('Select a dataset and classification target column.');
      const response = await runTstrBenchmark({
        datasetId, targetCol, taskType: 'classification', modelType: 'knn',
        algorithm, rowCount: sampleCount, seed: 42, testSize: 0.25,
        params: { correlationPreservation, bandwidthMultiplier, kNeighbors },
      });
      const result = response.data;
      if (!result?.job || !result?.tstrBenchmark || !result?.fidelity) throw new Error('Incomplete benchmark response; metrics are unavailable.');
      setJobResult(result.job);
      setAuditResult(result.fidelity);
      setTstrResult(result.tstrBenchmark);
      setModeBadge('LIVE_RESULT');
      setNotice(`Exploratory ${result.tstrBenchmark.benchmarkMode} completed. Single holdout; no statistical significance or privacy guarantee. Job ID: ${result.job.jobId}`);
    } catch (error) {
      setModeBadge('FAILED');
      setNotice(`${error.message} No demo metrics have been substituted. You can retry the run.`);
    } finally {
      setRunning(false);
    }
  };

  const rawSynthRows = Array.isArray(jobResult?.preview)
    ? jobResult.preview
    : Array.isArray(jobResult?.generatedData)
      ? jobResult.generatedData
      : Array.isArray(jobResult?.syntheticData)
        ? jobResult.syntheticData
        : [];
  const previewRows = rawSynthRows.slice(0, 8);
  const isMatrixRows = previewRows.length > 0 && Array.isArray(previewRows[0]);
  const previewCols = isMatrixRows
    ? jobResult?.headers || previewRows[0].map((_, idx) => `col_${idx + 1}`)
    : previewRows.length > 0
      ? Object.keys(previewRows[0])
      : [];

  const ksPassPct = auditResult?.ksPassedFraction != null ? `${Math.round(auditResult.ksPassedFraction * 100)}%` : 'Not evaluated';
  const ksPVal = auditResult?.ksPValueMean ?? 'Not evaluated';
  const ksDistances = (auditResult?.columnMetrics || []).map(metric => metric.ksStat).filter(Number.isFinite);
  const ksDistanceMean = ksDistances.length ? (ksDistances.reduce((sum, value) => sum + value, 0) / ksDistances.length).toFixed(4) : 'Not evaluated';
  const wassersteinVal = auditResult?.wassersteinMean ?? 'Not evaluated';
  const dcrVal = auditResult?.dcrPrivacyScore ?? 'Not evaluated';
  const zeroMemRate = auditResult?.nonDuplicateRate != null ? `${auditResult.nonDuplicateRate.toFixed(1)}% nonduplicate rows` : 'Not evaluated';
  const baseF1 = tstrResult?.baselineF1 ?? 'Not evaluated';
  const baseAcc = tstrResult?.baselineAccuracy ?? 'Not evaluated';
  const synthF1 = tstrResult?.syntheticF1 ?? 'Not evaluated';
  const synthAcc = tstrResult?.syntheticAccuracy ?? 'Not evaluated';
  const retentionStr = tstrResult?.tstrRetention != null ? `${tstrResult.tstrRetention.toFixed(1)}%` : 'Not defined';
  const liftStr = tstrResult?.macroF1Lift != null ? tstrResult.macroF1Lift.toFixed(4) : 'Not evaluated';
  const isRecommended = false; // A single holdout cannot establish a recommendation.

  return (
    <div className="synth-page">
      <header className="synth-header">
        <div>
          <span className="synth-eyebrow">Synthesizer lab</span>
          <h1 className="synth-title">Synthesis lab</h1>
          <p className="synth-subtitle">
            Generate synthetic tabular records, audit statistical fidelity (KS-test, Wasserstein-1,
            DCR privacy), and measure downstream generalization with Train-on-Synthetic,
            Test-on-Real (TSTR).
          </p>
        </div>

        <div className="synth-actions-bar">
          <button
            type="button"
            className="synth-btn synth-btn-primary"
            onClick={handleRunFullPipeline}
            disabled={running}
          >
            {running ? <Loader2 size={16} strokeWidth={1.5} /> : <Play size={16} strokeWidth={1.5} />}
            <span>{running ? 'Running pipeline' : 'Run synthesis and TSTR'}</span>
          </button>
        </div>
      </header>

      {notice && (
        <div className="synth-notice">
          <Sparkles size={16} />
          <span>{notice}</span>
        </div>
      )}

      <div className="synth-layout">
        <section className="synth-panel">
          <div className="synth-panel-title">
            <span>1. Generative Engine</span>
            {modeBadge && <span className="algo-tag">{modeBadge}</span>}
          </div>

          <div className="algo-list">
            {ALGORITHMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`algo-card ${algorithm === item.id ? 'active' : ''}`}
                onClick={() => setAlgorithm(item.id)}
              >
                <div className="algo-card-top">
                  <span>{item.name}</span>
                  <span className="algo-tag">{item.tag}</span>
                </div>
                <p className="algo-desc">{item.desc}</p>
              </button>
            ))}
          </div>

          <div className="synth-field">
            <label className="synth-label" htmlFor="synth-dataset-select">
              <span>Source Dataset</span>
            </label>
            <select
              id="synth-dataset-select"
              className="synth-select"
              value={datasetId}
              onChange={(e) => { setDatasetId(e.target.value); setTargetCol(''); }}
            >
              <option value="">Select a dataset</option>
              {datasets.map((ds) => {
                const id = ds._id || ds.id;
                return (
                  <option key={id} value={id}>
                    {ds.name}
                  </option>
                );
              })}
            </select>
          </div>

          <label className="synth-checkbox">
            <input type="checkbox" checked={demoMode} onChange={e => setDemoMode(e.target.checked)} />
            Illustrative demo mode (fixed examples, no measured results)
          </label>
          <div className="synth-field">
            <label className="synth-label" htmlFor="target-column">Classification target (regression unsupported)</label>
            <select id="target-column" className="synth-select" value={targetCol} onChange={e => setTargetCol(e.target.value)} disabled={demoMode}>
              <option value="">Select target column</option>
              {(datasets.find(ds => (ds._id || ds.id) === datasetId)?.headers || []).map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>
          <div className="synth-field">
            <label className="synth-label" htmlFor="synth-sample-count">
              <span>Sample Count</span>
              <span className="synth-label-val">{sampleCount} rows</span>
            </label>
            <input
              id="synth-sample-count"
              className="synth-range"
              type="range"
              min={50}
              max={1000}
              step={50}
              value={sampleCount}
              onChange={(e) => setSampleCount(Number(e.target.value))}
            />
          </div>

          <div className="synth-field">
            <label className="synth-label" htmlFor="synth-noise-var">
              <span>KDE bandwidth multiplier</span>
              <span className="synth-label-val">{bandwidthMultiplier.toFixed(2)}</span>
            </label>
            <input
              disabled={algorithm !== 'kde'}
              id="synth-noise-var"
              className="synth-range"
              type="range"
              min={0.1}
              max={3}
              step={0.1}
              value={bandwidthMultiplier}
              onChange={(e) => setBandwidthMultiplier(Number(e.target.value))}
            />
          </div>

          {algorithm === 'smote' && (
            <div className="synth-field">
              <label className="synth-label" htmlFor="synth-knn">
                <span>k-Nearest Neighbors</span>
                <span className="synth-label-val">k = {kNeighbors}</span>
              </label>
              <input
                id="synth-knn"
                className="synth-range"
                type="range"
                min={3}
                max={10}
                step={1}
                value={kNeighbors}
                onChange={(e) => setKNeighbors(Number(e.target.value))}
              />
            </div>
          )}

          <label className="synth-checkbox">
            <input
              type="checkbox"
              disabled={algorithm !== 'copula'}
              checked={correlationPreservation}
              onChange={(e) => setCorrelationPreservation(e.target.checked)}
            />
            <span>Enforce Positive Semi-Definite Correlation Preservation</span>
          </label>
        </section>

        <div className="synth-results-col">
          {!jobResult ? (
            <div
              className="synth-panel"
              style={{
                minHeight: '280px',
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              <FlaskConical size={34} color="#f59e0b" />
              <h2 style={{ fontSize: '1.1rem' }}>Ready to Synthesize &amp; Benchmark</h2>
              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.86rem',
                  maxWidth: '460px',
                  lineHeight: 1.5,
                }}
              >
                Select an algorithm on the left and click <strong>Run Full Synthesis &amp; TSTR</strong>{' '}
                to generate synthetic records, audit KS/Wasserstein/DCR fidelity, and measure
                downstream Macro F1 retention.
              </p>
            </div>
          ) : (
            <>
              <section className="synth-panel">
                <div className="synth-panel-title">
                  <span>2. Statistical Fidelity &amp; Privacy Audit</span>
                  <span className="algo-tag">
                    {jobResult.rowCount || previewRows.length} ROWS ·{' '}
                    {jobResult.metrics?.executionTimeMs ?? jobResult.durationMs ?? '—'}ms
                  </span>
                </div>

                <div className="metrics-kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">Mean KS distance</div>
                    <div className="kpi-value" style={{ color: 'var(--accent-emerald)' }}>
                      {ksDistanceMean}
                    </div>
                    <div className="kpi-sub">Non-rejection fraction: {ksPassPct}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">KS Mean p-Val</div>
                    <div className="kpi-value">{ksPVal}</div>
                    <div className="kpi-sub">
                      {typeof ksPVal === 'number' ? 'Approximate p-value; not proof of equivalence' : 'Unavailable for ties or small samples'}
                    </div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Wasserstein-1</div>
                    <div className="kpi-value">{wassersteinVal}</div>
                    <div className="kpi-sub">Earth Mover&apos;s Distance</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Closest-record distance</div>
                    <div className="kpi-value" style={{ color: 'var(--accent-cyan)' }}>
                      {dcrVal}
                    </div>
                    <div className="kpi-sub">{zeroMemRate}</div>
                  </div>
                </div>
              </section>

              <section className="synth-panel">
                <div className="synth-panel-title">
                  <span>3. Exploratory downstream benchmark</span>
                  <ShieldCheck size={16} color="#10b981" />
                </div>

                <div className={`verdict-banner ${isRecommended ? '' : 'warn'}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <CheckCircle2 size={18} color={isRecommended ? '#10b981' : '#f59e0b'} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                        Exploratory holdout result
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        Retention: {retentionStr} · F1 Lift: {liftStr}
                      </div>
                    </div>
                  </div>
                  <span className="verdict-badge">
                    {tstrResult?.verdict || 'NOT_EVALUATED'}
                  </span>
                </div>

                <div className="tstr-compare-grid">
                  <div className="tstr-card">
                    <div className="kpi-label" style={{ marginBottom: '0.5rem' }}>
                      Baseline (Real-Trained)
                    </div>
                    <div className="tstr-row">
                      <span>Macro F1</span>
                      <span className="mono">{baseF1}</span>
                    </div>
                    <div className="tstr-row">
                      <span>Accuracy</span>
                      <span className="mono">{baseAcc}</span>
                    </div>
                    <div className="tstr-row">
                      <span>Precision</span>
                      <span className="mono">{tstrResult?.baseline?.precision ?? '—'}</span>
                    </div>
                    <div className="tstr-row">
                      <span>Recall</span>
                      <span className="mono">{tstrResult?.baseline?.recall ?? '—'}</span>
                    </div>
                  </div>

                  <div className="tstr-card" style={{ borderColor: 'rgba(16, 185, 129, 0.35)' }}>
                    <div
                      className="kpi-label"
                      style={{ marginBottom: '0.5rem', color: 'var(--accent-emerald)' }}
                    >
                      {tstrResult?.benchmarkMode === 'AUGMENTED_TRTR' ? 'Augmented training' : 'TSTR (Synthetic-Trained)'}
                    </div>
                    <div className="tstr-row">
                      <span>Macro F1</span>
                      <span className="mono" style={{ color: 'var(--accent-emerald)' }}>
                        {synthF1}
                      </span>
                    </div>
                    <div className="tstr-row">
                      <span>Accuracy</span>
                      <span className="mono">{synthAcc}</span>
                    </div>
                    <div className="tstr-row">
                      <span>Precision</span>
                      <span className="mono">
                        {tstrResult?.synthetic?.precision ?? '—'}
                      </span>
                    </div>
                    <div className="tstr-row">
                      <span>Recall</span>
                      <span className="mono">
                        {tstrResult?.synthetic?.recall ?? '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="synth-panel">
                <div className="synth-panel-title">
                  <span>4. 3D Feature Manifold</span>
                </div>
                <Suspense
                  fallback={
                    <div
                      style={{
                        height: '300px',
                        background: '#07080d',
                        borderRadius: '10px',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  }
                >
                  <Manifold3DViewer
                    rows={rawSynthRows}
                    headers={previewCols}
                    algorithm={algorithm}
                  />
                </Suspense>
              </section>

              {previewRows.length > 0 && (
                <section className="synth-panel">
                  <div className="synth-panel-title">
                    <span>5. Generated Synthetic Matrix Preview</span>
                    <Activity size={16} strokeWidth={1.5} color="var(--text-secondary)" />
                  </div>
                  <div className="synth-table-wrap">
                    <table className="synth-table">
                      <thead>
                        <tr>
                          {previewCols.map((col) => (
                            <th key={col}>{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {previewRows.map((row, idx) => (
                          <tr key={idx}>
                            {previewCols.map((col, colIdx) => (
                              <td key={col}>
                                {String(isMatrixRows ? row[colIdx] ?? '' : row[col] ?? '')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
