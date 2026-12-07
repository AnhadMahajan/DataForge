import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  FileDown,
  FlaskConical,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getAuthToken } from '../../api/client';
import {
  buildLocalDemoResult,
  deleteSynthesisJob,
  fetchDatasetPreview,
  fetchDatasetsForLab,
  fetchSynthesisJobs,
  runFidelityAudit,
  runSynthesisJob,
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
  {
    id: 'gaussian_jitter',
    name: 'Gaussian Jitter',
    tag: 'Perturbation',
    desc: 'Stochastic Gaussian perturbation scaled to empirical feature standard deviations.',
  },
];

export default function SynthesizerPage() {
  const isAuthenticated = Boolean(getAuthToken());
  const [datasets, setDatasets] = useState([]);
  const [datasetId, setDatasetId] = useState('');
  const [realRows, setRealRows] = useState([]);
  const [realHeaders, setRealHeaders] = useState([]);
  const [runMode, setRunMode] = useState('benchmark'); // 'benchmark' | 'synthesize'
  const [targetCol, setTargetCol] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [algorithm, setAlgorithm] = useState('copula');
  const [sampleCount, setSampleCount] = useState(200);
  const [seed, setSeed] = useState(42);
  const [testSize, setTestSize] = useState(0.25);
  const [bandwidthMultiplier, setBandwidthMultiplier] = useState(1);
  const [jitterStd, setJitterStd] = useState(0.05);
  const [kNeighbors, setKNeighbors] = useState(5);
  const [correlationPreservation, setCorrelationPreservation] = useState(true);

  const [running, setRunning] = useState(false);
  const [modeBadge, setModeBadge] = useState(null);
  const [notice, setNotice] = useState('');
  const [jobResult, setJobResult] = useState(null);
  const [auditResult, setAuditResult] = useState(null);
  const [tstrResult, setTstrResult] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);

  const loadJobs = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const jobs = await fetchSynthesisJobs(10);
      setRecentJobs(Array.isArray(jobs) ? jobs : []);
    } catch {
      // Ignore transient history errors
    }
  }, []);

  useEffect(() => {
    if (!getAuthToken()) return;
    fetchDatasetsForLab()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setDatasets(list);
          const first = list[0];
          const firstId = first._id || first.id || '';
          setDatasetId(firstId);
          setTargetCol(first.targetColumn || '');
        }
      })
      .catch((error) => setNotice(error.message));
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    if (!datasetId || !getAuthToken()) {
      setRealRows([]);
      setRealHeaders([]);
      return;
    }
    let active = true;
    fetchDatasetPreview(datasetId, 100)
      .then((ds) => {
        if (active && ds) {
          setRealRows(Array.isArray(ds.preview) ? ds.preview : []);
          setRealHeaders(Array.isArray(ds.headers) ? ds.headers : []);
        }
      })
      .catch(() => {
        if (active) {
          setRealRows([]);
          setRealHeaders([]);
        }
      });
    return () => {
      active = false;
    };
  }, [datasetId]);

  const buildAlgorithmParams = () => {
    if (algorithm === 'copula') return { correlationPreservation };
    if (algorithm === 'kde') return { bandwidthMultiplier };
    if (algorithm === 'smote') return { kNeighbors };
    if (algorithm === 'gaussian_jitter') return { jitterStd };
    return {};
  };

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

      if (!getAuthToken()) {
        throw new Error('Sign in to run live synthesis/benchmarks, or check illustrative demo mode.');
      }
      if (!datasetId) {
        throw new Error('Select a source dataset first (upload or import a sample on the Datasets page).');
      }

      const params = buildAlgorithmParams();

      if (runMode === 'benchmark') {
        if (!targetCol) {
          throw new Error('Select a classification target column, or switch to "Synthesize + Fidelity Audit Only".');
        }
        const response = await runTstrBenchmark({
          datasetId,
          targetCol,
          taskType: 'classification',
          modelType: 'knn',
          algorithm,
          rowCount: sampleCount,
          seed: Number(seed) || 42,
          testSize: Number(testSize) || 0.25,
          params,
        });
        const result = response.data;
        if (!result?.job || !result?.tstrBenchmark || !result?.fidelity) {
          throw new Error('Incomplete benchmark response; metrics are unavailable.');
        }
        setJobResult(result.job);
        setAuditResult(result.fidelity);
        setTstrResult(result.tstrBenchmark);
        setModeBadge('LIVE_BENCHMARK');
        setNotice(`Exploratory ${result.tstrBenchmark.benchmarkMode} completed. Single holdout; no statistical significance or privacy guarantee. Job ID: ${result.job.jobId}`);
      } else {
        if (algorithm === 'smote' && !targetCol) {
          throw new Error('SMOTE-NC requires a classification target column to identify the minority class.');
        }
        const synthResponse = await runSynthesisJob({
          datasetId,
          algorithm,
          rowCount: sampleCount,
          seed: Number(seed) || 42,
          params,
          ...(targetCol ? { targetCol, taskType: 'classification' } : {}),
        });
        const synthJob = synthResponse?.data;
        if (!synthJob?.jobId) {
          throw new Error('Synthesis completed without returning a job ID.');
        }

        const auditResponse = await runFidelityAudit({
          datasetId,
          synthesisJobId: synthJob.jobId,
        });

        setJobResult(synthJob);
        setAuditResult(auditResponse?.data || null);
        setTstrResult(null);
        setModeBadge('SYNTHESIS_ONLY');
        setNotice(`Synthesized ${synthJob.rowCount} rows (${algorithm}) and completed statistical fidelity audit. Job ID: ${synthJob.jobId}`);
      }

      await loadJobs();
    } catch (error) {
      setModeBadge('FAILED');
      setNotice(`${error.message} No demo metrics have been substituted.`);
    } finally {
      setRunning(false);
    }
  };

  const handleDeleteJob = async (id) => {
    try {
      await deleteSynthesisJob(id);
      setRecentJobs((prev) => prev.filter((j) => j._id !== id));
    } catch (err) {
      setNotice(err.message || 'Failed to delete synthesis job.');
    }
  };

  const fullSynthRows = Array.isArray(jobResult?.syntheticData)
    ? jobResult.syntheticData
    : Array.isArray(jobResult?.generatedData)
      ? jobResult.generatedData
      : Array.isArray(jobResult?.preview)
        ? jobResult.preview
        : [];
  const previewRows = (Array.isArray(jobResult?.preview) ? jobResult.preview : fullSynthRows).slice(0, 8);
  const isMatrixRows = fullSynthRows.length > 0 && Array.isArray(fullSynthRows[0]);
  const previewCols = isMatrixRows
    ? jobResult?.headers || realHeaders || fullSynthRows[0].map((_, idx) => `col_${idx + 1}`)
    : fullSynthRows.length > 0
      ? Object.keys(fullSynthRows[0])
      : [];

  const ksPassPct = auditResult?.ksPassedFraction != null ? `${Math.round(auditResult.ksPassedFraction * 100)}%` : 'Not evaluated';
  const ksPVal = auditResult?.ksPValueMean ?? 'Not evaluated';
  const ksDistances = (auditResult?.columnMetrics || []).map((metric) => metric.ksStat).filter(Number.isFinite);
  const ksDistanceMean = ksDistances.length ? (ksDistances.reduce((sum, value) => sum + value, 0) / ksDistances.length).toFixed(4) : 'Not evaluated';
  const wassersteinVal = auditResult?.wassersteinMean != null ? Number(auditResult.wassersteinMean).toFixed(4) : 'Not evaluated';
  const dcrVal = auditResult?.dcrPrivacyScore != null ? Number(auditResult.dcrPrivacyScore).toFixed(4) : 'Not evaluated';
  const zeroMemRate = auditResult?.nonDuplicateRate != null ? `${auditResult.nonDuplicateRate.toFixed(1)}% nonduplicate rows` : 'Not evaluated';
  const baseF1 = tstrResult?.baselineF1 != null ? tstrResult.baselineF1.toFixed(4) : 'Not evaluated';
  const baseAcc = tstrResult?.baselineAccuracy != null ? tstrResult.baselineAccuracy.toFixed(4) : 'Not evaluated';
  const synthF1 = tstrResult?.syntheticF1 != null ? tstrResult.syntheticF1.toFixed(4) : 'Not evaluated';
  const synthAcc = tstrResult?.syntheticAccuracy != null ? tstrResult.syntheticAccuracy.toFixed(4) : 'Not evaluated';
  const retentionStr = tstrResult?.tstrRetention != null ? `${tstrResult.tstrRetention.toFixed(1)}%` : 'Not defined';
  const liftStr = tstrResult?.macroF1Lift != null ? tstrResult.macroF1Lift.toFixed(4) : 'Not evaluated';
  const isRecommended = false;

  const selectedDatasetObj = datasets.find((ds) => (ds._id || ds.id) === datasetId);

  return (
    <div className="synth-page">
      <header className="synth-header">
        <div>
          <span className="synth-eyebrow">Synthesizer lab</span>
          <h1 className="synth-title">Synthesis &amp; evaluation lab</h1>
          <p className="synth-subtitle">
            Generate synthetic tabular records, inspect statistical fidelity (KS-test, Wasserstein-1,
            closest-record distance), and optionally run an exploratory KNN holdout benchmark.
          </p>
        </div>

        <div className="synth-actions-bar">
          {jobResult?.jobId && (
            <Link className="synth-btn" to={`/exports?jobId=${encodeURIComponent(jobResult.jobId)}`}>
              <FileDown size={16} strokeWidth={1.5} />
              <span>Export this job</span>
            </Link>
          )}
          <button
            type="button"
            className="synth-btn synth-btn-primary"
            onClick={handleRunFullPipeline}
            disabled={running}
          >
            {running ? <Loader2 size={16} strokeWidth={1.5} /> : <Play size={16} strokeWidth={1.5} />}
            <span>
              {running
                ? 'Running pipeline...'
                : runMode === 'benchmark'
                  ? 'Run synthesis & benchmark'
                  : 'Run synthesis & audit'}
            </span>
          </button>
        </div>
      </header>

      {!isAuthenticated && (
        <div className="synth-notice">
          <ShieldCheck size={16} />
          <span>
            <Link to="/auth" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>Sign in</Link> to synthesize your uploaded datasets, or toggle illustrative demo mode below.
          </span>
        </div>
      )}

      {notice && (
        <div className="synth-notice">
          <Sparkles size={16} />
          <span>{notice}</span>
        </div>
      )}

      <div className="synth-layout">
        <section className="synth-panel">
          <div className="synth-panel-title">
            <span>1. Generative Engine &amp; Mode</span>
            {modeBadge && <span className="algo-tag">{modeBadge}</span>}
          </div>

          <div className="synth-mode-toggle" role="group" aria-label="Execution mode">
            <button
              type="button"
              className={`synth-mode-btn ${runMode === 'benchmark' ? 'active' : ''}`}
              onClick={() => setRunMode('benchmark')}
            >
              Holdout Benchmark (TSTR / TRTR)
            </button>
            <button
              type="button"
              className={`synth-mode-btn ${runMode === 'synthesize' ? 'active' : ''}`}
              onClick={() => setRunMode('synthesize')}
            >
              Synthesize + Audit Only
            </button>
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
              onChange={(e) => {
                const nextId = e.target.value;
                setDatasetId(nextId);
                const ds = datasets.find((d) => (d._id || d.id) === nextId);
                setTargetCol(ds?.targetColumn || '');
              }}
            >
              <option value="">Select a dataset</option>
              {datasets.map((ds) => {
                const id = ds._id || ds.id;
                return (
                  <option key={id} value={id}>
                    {ds.name} ({ds.rowCount} rows)
                  </option>
                );
              })}
            </select>
          </div>

          <label className="synth-checkbox">
            <input type="checkbox" checked={demoMode} onChange={(e) => setDemoMode(e.target.checked)} />
            Illustrative demo mode (fixed examples, no measured results)
          </label>

          <div className="synth-field">
            <label className="synth-label" htmlFor="target-column">
              <span>
                {runMode === 'benchmark'
                  ? 'Classification target (required for benchmark)'
                  : 'Target column (optional unless SMOTE)'}
              </span>
            </label>
            <select
              id="target-column"
              className="synth-select"
              value={targetCol}
              onChange={(e) => setTargetCol(e.target.value)}
              disabled={demoMode}
            >
              <option value="">{runMode === 'benchmark' ? 'Select target column' : 'None (unconditional synthesis)'}</option>
              {(selectedDatasetObj?.headers || []).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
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

          <div className="synth-inline-fields">
            <div className="synth-field">
              <label className="synth-label" htmlFor="synth-seed">
                <span>PRNG Seed</span>
              </label>
              <input
                id="synth-seed"
                type="number"
                min={1}
                max={2147483646}
                className="synth-select"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
              />
            </div>

            {runMode === 'benchmark' && (
              <div className="synth-field">
                <label className="synth-label" htmlFor="synth-test-size">
                  <span>Holdout Split</span>
                  <span className="synth-label-val">{Math.round(testSize * 100)}%</span>
                </label>
                <input
                  id="synth-test-size"
                  className="synth-range"
                  type="range"
                  min={0.15}
                  max={0.4}
                  step={0.05}
                  value={testSize}
                  onChange={(e) => setTestSize(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          {algorithm === 'kde' && (
            <div className="synth-field">
              <label className="synth-label" htmlFor="synth-noise-var">
                <span>KDE bandwidth multiplier</span>
                <span className="synth-label-val">{bandwidthMultiplier.toFixed(2)}</span>
              </label>
              <input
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
          )}

          {algorithm === 'gaussian_jitter' && (
            <div className="synth-field">
              <label className="synth-label" htmlFor="synth-jitter-std">
                <span>Gaussian jitter std ratio</span>
                <span className="synth-label-val">{jitterStd.toFixed(2)}</span>
              </label>
              <input
                id="synth-jitter-std"
                className="synth-range"
                type="range"
                min={0.01}
                max={0.5}
                step={0.01}
                value={jitterStd}
                onChange={(e) => setJitterStd(Number(e.target.value))}
              />
            </div>
          )}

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

          {algorithm === 'copula' && (
            <label className="synth-checkbox">
              <input
                type="checkbox"
                checked={correlationPreservation}
                onChange={(e) => setCorrelationPreservation(e.target.checked)}
              />
              <span>Enforce Positive Semi-Definite Correlation Preservation</span>
            </label>
          )}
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
              <h2 style={{ fontSize: '1.1rem' }}>Ready to Synthesize &amp; Audit</h2>
              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.86rem',
                  maxWidth: '460px',
                  lineHeight: 1.5,
                }}
              >
                Choose a generator, source dataset, and execution mode on the left, then click{' '}
                <strong>{runMode === 'benchmark' ? 'Run synthesis & benchmark' : 'Run synthesis & audit'}</strong>.
              </p>
            </div>
          ) : (
            <>
              <section className="synth-panel">
                <div className="synth-panel-title">
                  <span>2. Statistical Fidelity &amp; Closest-Record Diagnostics</span>
                  <span className="algo-tag">
                    {jobResult.rowCount || previewRows.length} ROWS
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
                      {typeof ksPVal === 'number' ? 'Approximate; null on ties/small N' : 'Unavailable for ties or small samples'}
                    </div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Wasserstein-1</div>
                    <div className="kpi-value">{wassersteinVal}</div>
                    <div className="kpi-sub">Exact empirical CDF integral</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Closest-record distance</div>
                    <div className="kpi-value" style={{ color: 'var(--accent-cyan)' }}>
                      {dcrVal}
                    </div>
                    <div className="kpi-sub">{zeroMemRate} (diagnostic only)</div>
                  </div>
                </div>
              </section>

              {tstrResult && (
                <section className="synth-panel">
                  <div className="synth-panel-title">
                    <span>3. Exploratory downstream benchmark (KNN)</span>
                    <ShieldCheck size={16} color="#10b981" />
                  </div>

                  <div className={`verdict-banner ${isRecommended ? '' : 'warn'}`}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <CheckCircle2 size={18} color="#f59e0b" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {tstrResult.benchmarkMode === 'AUGMENTED_TRTR'
                            ? 'Exploratory augmented training (AUGMENTED_TRTR)'
                            : 'Exploratory holdout result (TSTR)'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          Retention: {retentionStr} · F1 Lift: {liftStr} · Test rows: {tstrResult.testSampleCount ?? '—'}
                        </div>
                      </div>
                    </div>
                    <span className="verdict-badge">
                      {tstrResult?.verdict || 'EXPLORATORY'}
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
                        <span className="mono">{tstrResult?.baseline?.precision != null ? tstrResult.baseline.precision.toFixed(4) : '—'}</span>
                      </div>
                      <div className="tstr-row">
                        <span>Recall</span>
                        <span className="mono">{tstrResult?.baseline?.recall != null ? tstrResult.baseline.recall.toFixed(4) : '—'}</span>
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
                          {tstrResult?.synthetic?.precision != null ? tstrResult.synthetic.precision.toFixed(4) : '—'}
                        </span>
                      </div>
                      <div className="tstr-row">
                        <span>Recall</span>
                        <span className="mono">
                          {tstrResult?.synthetic?.recall != null ? tstrResult.synthetic.recall.toFixed(4) : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {Array.isArray(tstrResult?.confusionMatrix) && Array.isArray(tstrResult?.classes) && (
                    <div className="confusion-block">
                      <div className="kpi-label" style={{ marginBottom: '0.5rem' }}>
                        Holdout Confusion Matrix (Rows = Actual, Cols = Predicted)
                      </div>
                      <div className="synth-table-wrap">
                        <table className="synth-table">
                          <thead>
                            <tr>
                              <th>Actual \ Pred</th>
                              {tstrResult.classes.map((cls) => (
                                <th key={String(cls)}>{String(cls)}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tstrResult.confusionMatrix.map((row, rIdx) => (
                              <tr key={rIdx}>
                                <td><strong>{String(tstrResult.classes[rIdx])}</strong></td>
                                {row.map((count, cIdx) => (
                                  <td key={cIdx} className={rIdx === cIdx ? 'cm-diag' : ''}>
                                    {count}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </section>
              )}

              <section className="synth-panel">
                <div className="synth-panel-title">
                  <span>{tstrResult ? '4' : '3'}. 3D Feature Manifold (Real vs. Synthetic)</span>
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
                    rows={fullSynthRows}
                    realRows={demoMode ? [] : realRows}
                    headers={previewCols}
                    algorithm={algorithm}
                  />
                </Suspense>
              </section>

              {previewRows.length > 0 && (
                <section className="synth-panel">
                  <div className="synth-panel-title">
                    <span>{tstrResult ? '5' : '4'}. Generated Synthetic Matrix Preview</span>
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

          {isAuthenticated && recentJobs.length > 0 && (
            <section className="synth-panel">
              <div className="synth-panel-title">
                <span>Saved Synthesis Jobs</span>
                <span className="algo-tag">{recentJobs.length} RECENT</span>
              </div>
              <div className="synth-table-wrap">
                <table className="synth-table">
                  <thead>
                    <tr>
                      <th>Job</th>
                      <th>Algorithm</th>
                      <th>Rows</th>
                      <th>Seed</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentJobs.map((job) => (
                      <tr key={job._id}>
                        <td>{job.name}</td>
                        <td>{job.algorithm}</td>
                        <td>{job.rowCount}</td>
                        <td>{job.seed}</td>
                        <td style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <Link
                            to={`/exports?jobId=${encodeURIComponent(job._id)}`}
                            style={{ color: 'var(--accent-cyan)', textDecoration: 'underline' }}
                          >
                            Export
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job._id)}
                            aria-label={`Delete ${job.name}`}
                            style={{ color: '#f43f5e', background: 'none', border: 'none', padding: 0 }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
