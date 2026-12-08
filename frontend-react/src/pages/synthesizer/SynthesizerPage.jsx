import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  FileDown,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  deleteEvaluationReport,
  deleteSynthesisJob,
  fetchDatasetPreview,
  fetchEvaluationReports,
  fetchSynthesisJobs,
  runSynthesisJob,
  runTstrBenchmark,
} from './synthesizerService';
import { apiRequest } from '../../api/client';
import { listDatasets, importSampleDataset, uploadDataset } from '../datasets/datasetService';
import DistributionReview from './DistributionReview';
import './synthesizer.css';

const Manifold3DViewer = lazy(() => import('./Manifold3DViewer'));

const ALGORITHMS = [
  {
    id: 'copula',
    name: 'Gaussian Copula',
    tag: 'Rank-based',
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
  const [query] = useSearchParams();
  const requestedDataset = query.get('datasetId');
  const [datasets, setDatasets] = useState([]);
  const [sourcePage, setSourcePage] = useState(1);
  const [sourcePages, setSourcePages] = useState(1);
  const [datasetId, setDatasetId] = useState('');
  const [realRows, setRealRows] = useState([]);
  const [realHeaders, setRealHeaders] = useState([]);
  const [runMode, setRunMode] = useState(() => query.get('mode') === 'benchmark' ? 'benchmark' : 'synthesize'); // 'benchmark' | 'synthesize'
  const [includeAudit, setIncludeAudit] = useState(true);
  const [taskType, setTaskType] = useState('classification'); // 'classification' | 'regression'
  const [modelType, setModelType] = useState('knn');
  const [targetCol, setTargetCol] = useState('');
  const [algorithm, setAlgorithm] = useState('copula');
  const [sampleCount, setSampleCount] = useState(200);
  const [seed, setSeed] = useState(42);
  const [runs, setRuns] = useState(1);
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
  const [reports, setReports] = useState([]);
  const [compareIds, setCompareIds] = useState([]);

  const loadJobs = useCallback(async () => {
    try {
      const [jobs, evalReports] = await Promise.all([
        fetchSynthesisJobs(10),
        fetchEvaluationReports(),
      ]);
      setRecentJobs(Array.isArray(jobs) ? jobs : []);
      setReports(Array.isArray(evalReports) ? evalReports : []);
    } catch (error) {
      setNotice('Could not load saved history. ' + error.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    setSourceBusy(true);
    listDatasets(1, 25)
      .then(async ({data: list, pages}) => {
        let source = list.find(item => item._id === requestedDataset);
        if (requestedDataset && !source) {
          source = await fetchDatasetPreview(requestedDataset, 1);
          list = [source, ...list];
        }
        if (!active) return;
        setDatasets(list);
        setSourcePage(1);
        setSourcePages(pages);
        selectSource(source ?? list[0]);
      })
      .catch((error) => { if (active) setNotice(error.message); }).finally(()=>{if(active)setSourceBusy(false);});
    loadJobs();
    return () => { active = false; };
  }, [loadJobs, requestedDataset]);

  useEffect(() => {
    if (!datasetId) {
      setRealRows([]);
      setRealHeaders([]);
      return;
    }
    let active = true;
    setRealRows([]);
    setRealHeaders([]);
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

  const [conditionBy,setConditionBy]=useState('');
  const [keepRange,setKeepRange]=useState(true);
  const [keepIntegers,setKeepIntegers]=useState(true);
  const [draft,setDraft]=useState(null);
  const [working,setWorking]=useState('');
  const [runName,setRunName]=useState('');
  const [sourceBusy,setSourceBusy]=useState(true);
  function selectSource(ds) {
    setDatasetId(ds?._id || '');
    const target=ds?.targetColumn || '';
    setTargetCol(target);
    const meta=ds?.columns?.find(c=>c.name===target);
    setTaskType(meta?.dataType==='numeric' && meta.uniqueCount>12 ? 'regression':'classification');
    setConditionBy(''); setDraft(null); setJobResult(null); setAuditResult(null); setTstrResult(null); setModeBadge(null);

  }
  async function moreSources() {
    setWorking('sources');
    try {
      const {data, pages} = await listDatasets(sourcePage + 1, 25);
      setDatasets(previous => [...previous, ...data.filter(d => !previous.some(p => p._id === d._id))]);
      setSourcePage(sourcePage + 1);
      setSourcePages(pages);
    } catch (error) { setNotice(error.message); }
    finally { setWorking(''); }
  }
  async function uploadSource(e) {
    const file=e?.target.files[0];
    if (e) {
      e.target.value='';
      if (!file) return;
    }
    setWorking('upload'); setNotice('');
    try {
      const {data}=(file ? await uploadDataset({file}) : await importSampleDataset());
      setDatasets(previous=>[data,...previous.filter(d=>d._id!==data._id)]);
      selectSource(data);
      setNotice('Source ready: '+data.name);
    } catch(error) { setNotice(error.message); } finally { setWorking(''); }
  }
  const buildAlgorithmParams = () => {
    if (algorithm === 'copula') return { correlationPreservation, ...(conditionBy && conditionBy!==targetCol ? {conditionBy}: {}) };
    const rules={keepRange,keepIntegers};
    if (algorithm === 'kde') return { ...rules, bandwidthMultiplier };
    if (algorithm === 'smote') return { ...rules, kNeighbors };
    return { ...rules, jitterStd };
  };
  const previewConfig=JSON.stringify({datasetId,algorithm,params:buildAlgorithmParams(),seed:Number(seed),
    ...(targetCol?{targetCol,taskType}:{})});
  async function previewBatch() {
    setWorking('preview'); setNotice('');
    try {
      const {data}=await apiRequest('/synthesis/preview',{method:'POST',body:previewConfig});
      setDraft({config:previewConfig,...data});
    } catch(error) {setDraft(null);setNotice(error.message);} finally {setWorking('');}
  }

  const handleRunFullPipeline = async () => {
    setRunning(true);
    setNotice('');
    setJobResult(null);
    setAuditResult(null);
    setTstrResult(null);
    setModeBadge(null);

    try {
      if (!datasetId) {
        throw new Error('Choose or upload a source table.');
      }

      const params = buildAlgorithmParams();

      if (runMode === 'benchmark') {
        if (!targetCol) {
          throw new Error('Select a target column, or switch to "Generate rows".');
        }
        const response = await runTstrBenchmark({
          datasetId,
          targetCol,
          taskType,
          modelType,
          ...(runName.trim()?{title:runName.trim()}:{}),
          algorithm,
          rowCount: sampleCount,
          seed: seed === '' ? 42 : Number(seed),
          runs: Number(runs) || 1,
          testSize: Number(testSize) || 0.25,
          params,
        });
        const result = response.data;
        if (!result?.job || !result?.tstrBenchmark || !result?.fidelity) {
          throw new Error('Incomplete benchmark response; metrics are unavailable.');
        }
        setJobResult({ ...result.job, reportId: result.reportId, algorithm, sourcePreview:realRows });
        setAuditResult(result.fidelity);
        setTstrResult(result.tstrBenchmark);
        setModeBadge('Benchmarked run');
        setNotice(`Exploratory ${result.tstrBenchmark.benchmarkMode} (${result.tstrBenchmark.taskType}, ${result.tstrBenchmark.runs} split${result.tstrBenchmark.runs > 1 ? 's' : ''}) completed. Job ID: ${result.job.jobId}`);
      } else {
        if (algorithm === 'smote' && (!targetCol || taskType !== 'classification')) {
          throw new Error('SMOTE-NC requires a classification target column to identify the minority class.');
        }
        const synthResponse = await runSynthesisJob({
          audit:includeAudit, ...(runName.trim()?{name:runName.trim()}:{}),
          datasetId,
          algorithm,
          rowCount: sampleCount,
          seed: seed === '' ? 42 : Number(seed),
          params,
          ...(targetCol ? { targetCol, taskType } : {}),
        });
        const synthJob = synthResponse?.data;
        if (!synthJob?.jobId) {
          throw new Error('Synthesis completed without returning a job ID.');
        }

        setJobResult({...synthJob,sourcePreview:realRows});
        setAuditResult(synthJob.fidelity);
        setTstrResult(null);
        setModeBadge(synthJob.fidelity ? 'Audited run' : 'Generated run');
        setNotice(`Synthesized ${synthJob.rowCount} rows (${algorithm}) ${synthJob.fidelity ? 'with a fidelity audit' : 'without an audit'}. Job ID: ${synthJob.jobId}`);
      }

      await loadJobs();
    } catch (error) {
      setModeBadge('FAILED');
      setNotice(error.message);
      await loadJobs();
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

  const handleDeleteReport = async (id) => {
    try {
      await deleteEvaluationReport(id);
      setReports((prev) => prev.filter((r) => r._id !== id));
      setCompareIds((prev) => prev.filter((cid) => cid !== id));
    } catch (err) {
      setNotice(err.message || 'Failed to delete evaluation report.');
    }
  };

  const toggleCompareReport = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((cid) => cid !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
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

  const selectedDatasetObj = datasets.find((ds) => (ds._id || ds.id) === datasetId);

  const invalidGenerator = !Number.isInteger(seed) || seed < 1 || seed > 2147483646 ||
    (algorithm === 'smote' && (!targetCol || taskType !== 'classification'));
  return (
    <div className="synth-page">
      <header className="synth-header">
        <div>

          <h1 className="synth-title">Synthesizer</h1>
          <p className="synth-subtitle">
            Generate new rows from your table. Compare their distributions with the source, or use a real holdout to measure how much predictive signal they retain.
          </p>
        </div>

        <div className="synth-actions-bar">
          <Link className="synth-btn" to={jobResult?.jobId ? '/runs?jobId=' + encodeURIComponent(jobResult.jobId) : '/runs'}>{jobResult?.jobId ? 'Inspect saved run' : 'Saved runs'}</Link>
          <Link className="synth-btn" to={jobResult?.reportId ? '/reports?reportId=' + encodeURIComponent(jobResult.reportId) : '/reports'}>{jobResult?.reportId ? 'Open benchmark report' : 'Evaluation reports'}</Link>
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
            disabled={invalidGenerator || running || !!working || sourceBusy || !datasetId || !Number.isInteger(sampleCount) || sampleCount<1 || (runMode==='benchmark' && !targetCol)}
          >
            {running ? <Loader2 size={16} strokeWidth={1.5} /> : <Play size={16} strokeWidth={1.5} />}
            <span>
              {running
                ? 'Running pipeline...'
                : runMode === 'benchmark'
                  ? 'Run synthesis & benchmark'
                  : includeAudit ? 'Generate & audit' : 'Generate rows'}
            </span>
          </button>
        </div>
      </header>

      {notice && (
        <div className="synth-notice" role="status">
          <Sparkles size={16} />
          <span>{notice}</span>
        </div>
      )}

      <fieldset className="synth-panel source-dock" disabled={running || !!working || sourceBusy}>
        <legend>Source table</legend>
        <label>Upload CSV or JSON<input type="file" accept=".csv,.json" onChange={uploadSource}/></label>
        <label>Saved sources<select className="synth-select" value={datasetId} onChange={e=>selectSource(datasets.find(d=>d._id===e.target.value))}>
          <option value="">Choose a saved table</option>{datasets.map(ds=><option key={ds._id} value={ds._id}>{ds.name}</option>)}
        </select></label>
        <div>{selectedDatasetObj && <strong>{selectedDatasetObj.rowCount} rows · {selectedDatasetObj.headers.length} columns</strong>}
          {sourcePage < sourcePages && <button className="synth-btn" type="button" onClick={moreSources}>Load more sources</button>}
          {!datasets.length && !sourceBusy && <button className="synth-btn" type="button" onClick={()=>uploadSource()}>Use a sample table</button>}</div>
      </fieldset>
      {working==='upload' && <p role="status">Uploading and profiling your source…</p>}
      <div className="synth-layout">
        <fieldset className="synth-panel synth-controls" disabled={running || !!working}>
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
              Generate rows
            </button>
          </div>

          {runMode === 'synthesize' && <label className="synth-field">
            <span><input type="checkbox" checked={includeAudit} onChange={e => setIncludeAudit(e.target.checked)} /> Compare with source after generation</span>
            <small>Includes column distributions and closest-record distances. Larger tables take longer to audit.</small>
          </label>}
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
            <label className="synth-label" htmlFor="target-column">
              <span>
                {runMode === 'benchmark'
                  ? `${taskType === 'regression' ? 'Regression' : 'Classification'} target (required for benchmark)`
                  : 'Target column (optional unless SMOTE)'}
              </span>
            </label>
            <select
              id="target-column"
              className="synth-select"
              value={targetCol}
              onChange={(e) => {
                const nextTarget = e.target.value;
                setTargetCol(nextTarget);
                const colMeta = selectedDatasetObj?.columns?.find((c) => c.name === nextTarget);
                if (colMeta?.dataType === 'numeric' && (colMeta.uniqueCount ?? 0) > 12) {
                  setTaskType('regression');
                } else if (nextTarget) {
                  setTaskType('classification');
                }
              }}

            >
              <option value="">{runMode === 'benchmark' ? 'Select target column' : 'None (unconditional synthesis)'}</option>
              {(selectedDatasetObj?.headers || []).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {targetCol && (
            <div className="synth-field">
              <span className="synth-label">Target Task Type</span>
              <div className="synth-mode-toggle" role="group" aria-label="Task type">
                <button
                  type="button"
                  className={`synth-mode-btn ${taskType === 'classification' ? 'active' : ''}`}
                  onClick={() => setTaskType('classification')}
                >
                  Classification
                </button>
                <button
                  type="button"
                  className={`synth-mode-btn ${taskType === 'regression' ? 'active' : ''}`}
                  onClick={() => {
                    setTaskType('regression');
                    if (algorithm === 'smote') setAlgorithm('copula');
                  }}
                >
                  Regression
                </button>
              </div>
            </div>
          )}

          <div className="synth-field">
            <label className="synth-label" htmlFor="synth-sample-count">
              <span>Sample Count</span>
              <span className="synth-label-val">{sampleCount} rows</span>
            </label>
            <input
              id="synth-sample-count"
              className="synth-select"
              type="number"
              min={1}
              step={1}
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

          {runMode === 'benchmark' && <div className="synth-field">
            <label htmlFor="synth-model" className="synth-label">Benchmark estimator</label>
            <select id="synth-model" className="synth-select" value={modelType} onChange={e => setModelType(e.target.value)}>
              <option value="knn">3-nearest-neighbors</option>
              <option value="decision_tree">Decision tree · depth 4</option>
            </select>
          </div>}
          {runMode === 'benchmark' && (
            <div className="synth-field">
              <label className="synth-label" htmlFor="synth-runs">
                <span>Multi-Seed Holdout Repeats</span>
                <span className="synth-label-val">{runs} split{runs > 1 ? 's' : ''}</span>
              </label>
              <select
                id="synth-runs"
                className="synth-select"
                value={runs}
                onChange={(e) => setRuns(Number(e.target.value))}

              >
                <option value={1}>1 split (seed {seed})</option>
                <option value={3}>3 splits (seeds {seed}–{seed + 2}, mean ± std)</option>
                <option value={5}>5 splits (seeds {seed}–{seed + 4}, mean ± std)</option>
              </select>
            </div>
          )}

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
              <span>Model correlations between numeric columns</span>
            </label>
          )}
          {algorithm==='copula' ? <label className="synth-field">Fit within a category
            <select className="synth-select" value={conditionBy===targetCol?'':conditionBy} onChange={e=>setConditionBy(e.target.value)}>
              <option value="">Pool categories</option>{selectedDatasetObj?.columns?.filter(c=>c.dataType==='categorical' && c.name!==targetCol).map(c=><option key={c.name}>{c.name}</option>)}
            </select><small>Fits separate numeric distributions within each selected category and target class.</small></label> :
            <div className="synth-field"><label><input type="checkbox" checked={keepRange} onChange={e=>setKeepRange(e.target.checked)}/> Keep numeric values within the observed group range</label>
            <label><input type="checkbox" checked={keepIntegers} onChange={e=>setKeepIntegers(e.target.checked)}/> Keep whole-number columns integral</label></div>}
          <label className="synth-field">Run name (optional)<input className="synth-select" value={runName} maxLength={100} onChange={e=>setRunName(e.target.value)}/></label>
        </fieldset>

        <div className="synth-results-col">
          <section className="synth-panel"><div className="synth-panel-title"><h2>Sample bench</h2>
            <button className="synth-btn" disabled={invalidGenerator || !datasetId || running || !!working || sourceBusy} onClick={previewBatch}>{working==='preview'?'Generating…':'Preview 12 rows'}</button></div>
            <p>Inspect a small, unsaved batch fitted to your source. A benchmark fits its generator separately on training rows.</p>
            {draft?.config===previewConfig && <div className="synth-table-wrap"><table className="synth-table"><thead><tr>{draft.headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>{draft.preview.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v===null?'—':String(v)}</td>)}</tr>)}</tbody></table></div>}
          </section>
          {!jobResult ? (
            <section className="synth-panel">
              <h2>Source preview</h2>
              {realRows.length ? <div className="synth-table-wrap"><table className="synth-table">
                <thead><tr>{realHeaders.map(h=><th key={h}>{h}</th>)}</tr></thead>
                <tbody>{realRows.slice(0,5).map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{value==null?'—':String(value)}</td>)}</tr>)}</tbody>
              </table></div> : <p>{datasetId ? 'Source preview unavailable or loading.' : 'Upload a table or use the sample above to see its columns and first five rows.'}</p>}
            </section>
          ) : (
            <>
              <DistributionReview fidelity={auditResult} benchmark={Boolean(tstrResult)} />
              {auditResult && <section className="synth-panel">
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

                {Array.isArray(auditResult?.columnMetrics) && auditResult.columnMetrics.length > 0 && (
                  <div className="col-fidelity-block">
                    <div className="kpi-label" style={{ marginBottom: '0.5rem' }}>
                      Per-Column Statistical Fidelity ({auditResult.columnMetrics.length} columns)
                    </div>
                    <div className="synth-table-wrap">
                      <table className="synth-table">
                        <thead>
                          <tr>
                            <th>Column</th>
                            <th>Type</th>
                            <th>KS Stat</th>
                            <th>KS p-Val</th>
                            <th>Check</th>
                            <th>Wasserstein-1</th>
                            <th>Cat TVD</th>
                            <th>Missing Drift</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditResult.columnMetrics.map((col, colIdx) => {
                            const colName = col.column || col.name || `col_${colIdx}`;
                            const wassersteinMetric = col.wasserstein ?? col.wasserstein1;
                            const realMissPct = col.missingReal != null ? (Number(col.missingReal) * 100).toFixed(1) : '0.0';
                            const synthMissPct = col.missingSynthetic != null ? (Number(col.missingSynthetic) * 100).toFixed(1) : '0.0';
                            return (
                              <tr key={colName}>
                                <td><strong>{colName}</strong></td>
                                <td>{col.dataType}</td>
                                <td>{col.ksStat != null ? Number(col.ksStat).toFixed(4) : '—'}</td>
                                <td>{col.ksPVal != null ? Number(col.ksPVal).toFixed(4) : '—'}</td>
                                <td>
                                  {col.passed === true ? (
                                    <span className="pill-pass">PASS</span>
                                  ) : col.passed === false ? (
                                    <span className="pill-warn">DRIFT</span>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td>{wassersteinMetric != null ? Number(wassersteinMetric).toFixed(4) : '—'}</td>
                                <td>{col.totalVariation != null ? Number(col.totalVariation).toFixed(4) : '—'}</td>
                                <td>{`${realMissPct}% → ${synthMissPct}%`}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>}

              {tstrResult && (
                <section className="synth-panel">
                  <div className="synth-panel-title">
                    <span>
                      3. Exploratory downstream benchmark ({tstrResult.modelType === 'decision_tree' ? 'Decision tree' : '3-NN'} · {tstrResult.taskType === 'regression' ? 'Regression' : 'Classification'})
                    </span>
                    <ShieldCheck size={16} color="#10b981" />
                  </div>

                  <div className="verdict-banner warn">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <CheckCircle2 size={18} color="#f59e0b" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {tstrResult.benchmarkMode === 'AUGMENTED_TRTR'
                            ? 'Exploratory augmented training (AUGMENTED_TRTR)'
                            : 'Exploratory holdout result (TSTR)'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {tstrResult.taskType === 'regression'
                            ? `R² Lift: ${tstrResult.r2Lift != null ? tstrResult.r2Lift.toFixed(4) : '—'} · RMSE Delta: ${tstrResult.rmseDelta != null ? tstrResult.rmseDelta.toFixed(4) : '—'} · Test rows: ${tstrResult.testSampleCount ?? '—'}`
                            : `Retention: ${retentionStr} · F1 Lift: ${liftStr} · Test rows: ${tstrResult.testSampleCount ?? '—'}`}
                          {tstrResult.runs > 1 ? ` · ${tstrResult.runs} splits (mean ± std)` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="verdict-badge">
                      {tstrResult?.verdict || 'EXPLORATORY'}
                    </span>
                  </div>

                  {tstrResult.taskType === 'regression' ? (
                    <div className="tstr-compare-grid">
                      <div className="tstr-card">
                        <div className="kpi-label" style={{ marginBottom: '0.5rem' }}>
                          Baseline (real training rows)
                        </div>
                        <div className="tstr-row">
                          <span>R² Score</span>
                          <span className="mono">
                            {tstrResult.baselineR2 != null ? tstrResult.baselineR2.toFixed(4) : '—'}
                            {tstrResult.runs > 1 && tstrResult.summaryStats?.baselineStd != null
                              ? ` ± ${tstrResult.summaryStats.baselineStd.toFixed(4)}`
                              : ''}
                          </span>
                        </div>
                        <div className="tstr-row">
                          <span>RMSE</span>
                          <span className="mono">
                            {tstrResult.baselineRmse != null ? tstrResult.baselineRmse.toFixed(4) : '—'}
                          </span>
                        </div>
                        <div className="tstr-row">
                          <span>MAE</span>
                          <span className="mono">
                            {tstrResult.baselineMae != null ? tstrResult.baselineMae.toFixed(4) : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="tstr-card" style={{ borderColor: 'rgba(16, 185, 129, 0.35)' }}>
                        <div className="kpi-label" style={{ marginBottom: '0.5rem', color: 'var(--accent-emerald)' }}>
                          Generated training arm
                        </div>
                        <div className="tstr-row">
                          <span>R² Score</span>
                          <span className="mono" style={{ color: 'var(--accent-emerald)' }}>
                            {tstrResult.syntheticR2 != null ? tstrResult.syntheticR2.toFixed(4) : '—'}
                            {tstrResult.runs > 1 && tstrResult.summaryStats?.syntheticStd != null
                              ? ` ± ${tstrResult.summaryStats.syntheticStd.toFixed(4)}`
                              : ''}
                          </span>
                        </div>
                        <div className="tstr-row">
                          <span>RMSE</span>
                          <span className="mono">
                            {tstrResult.syntheticRmse != null ? tstrResult.syntheticRmse.toFixed(4) : '—'}
                          </span>
                        </div>
                        <div className="tstr-row">
                          <span>MAE</span>
                          <span className="mono">
                            {tstrResult.syntheticMae != null ? tstrResult.syntheticMae.toFixed(4) : '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="tstr-compare-grid">
                        <div className="tstr-card">
                          <div className="kpi-label" style={{ marginBottom: '0.5rem' }}>
                            Baseline (Real-Trained)
                          </div>
                          <div className="tstr-row">
                            <span>Macro F1</span>
                            <span className="mono">
                              {baseF1}
                              {tstrResult.runs > 1 && tstrResult.summaryStats?.baselineStd != null
                                ? ` ± ${tstrResult.summaryStats.baselineStd.toFixed(4)}`
                                : ''}
                            </span>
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
                              {tstrResult.runs > 1 && tstrResult.summaryStats?.syntheticStd != null
                                ? ` ± ${tstrResult.summaryStats.syntheticStd.toFixed(4)}`
                                : ''}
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

                      {Array.isArray(tstrResult?.confusionMatrix) && Array.isArray(tstrResult?.classes) && tstrResult.classes.length > 0 && (
                        <div className="confusion-block">
                          <div className="kpi-label" style={{ marginBottom: '0.5rem' }}>
                            Holdout Confusion Matrix {tstrResult.runs > 1 ? `(Split 1 · Seed ${tstrResult.provenance?.seed})` : ''} (Rows = Actual, Cols = Predicted)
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
                    </>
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
                    realRows={jobResult.sourcePreview ?? []}
                    headers={previewCols}
                    algorithm={jobResult.algorithm}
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

          {reports.length > 0 && (
            <section className="synth-panel">
              <div className="synth-panel-title">
                <span>Saved Evaluation Reports ({reports.length})</span>
                <span className="algo-tag">SELECT 2 TO COMPARE</span>
              </div>

              {compareIds.length === 2 && (() => {
                const compared = compareIds.map((cid) => reports.find((r) => r._id === cid)).filter(Boolean);
                if (compared.length !== 2) return null;
                return (
                  <div className="report-compare-grid">
                    {compared.map((rep, idx) => {
                      const bench = rep.tstrBenchmark || {};
                      const fid = rep.fidelity || {};
                      const isReg = bench.taskType === 'regression';
                      const metricLabel = isReg ? 'R² (Base / Synth)' : 'Macro F1 (Base / Synth)';
                      const baseVal = isReg ? bench.baselineR2 : bench.baselineF1;
                      const synVal = isReg ? bench.syntheticR2 : bench.syntheticF1;
                      return (
                        <div key={rep._id} className="report-compare-card">
                          <div className="kpi-label">
                            Compare #{idx + 1} · {bench.provenance?.algorithm || rep.provenance?.algorithm || 'Unavailable'}
                          </div>
                          <div className="tstr-row">
                            <span>Target / Task</span>
                            <span className="mono">{rep.targetColumn} ({bench.taskType || 'Unavailable'})</span>
                          </div>
                          <div className="tstr-row">
                            <span>{metricLabel}</span>
                            <span className="mono">
                              {baseVal != null ? Number(baseVal).toFixed(4) : '—'} / {synVal != null ? Number(synVal).toFixed(4) : '—'}
                            </span>
                          </div>
                          <div className="tstr-row">
                            <span>Wasserstein-1</span>
                            <span className="mono">{fid.wassersteinMean != null ? Number(fid.wassersteinMean).toFixed(4) : '—'}</span>
                          </div>
                          <div className="tstr-row">
                            <span>Closest-Record Dist</span>
                            <span className="mono">{fid.dcrPrivacyScore != null ? Number(fid.dcrPrivacyScore).toFixed(4) : '—'}</span>
                          </div>
                          <div className="tstr-row">
                            <span>Holdout Splits</span>
                            <span className="mono">{rep.runs ?? bench.runs ?? '—'} ({rep.scientificValidity})</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="synth-table-wrap">
                <table className="synth-table">
                  <thead>
                    <tr>
                      <th>Target</th>
                      <th>Task</th>
                      <th>Algorithm</th>
                      <th>Splits</th>
                      <th>Synth Metric</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((rep) => {
                      const bench = rep.tstrBenchmark || {};
                      const isReg = bench.taskType === 'regression';
                      const synVal = isReg ? bench.syntheticR2 : bench.syntheticF1;
                      const isSelected = compareIds.includes(rep._id);
                      return (
                        <tr key={rep._id}>
                          <td>{rep.targetColumn}</td>
                          <td>{bench.taskType || 'Unavailable'}</td>
                          <td>{rep.provenance?.algorithm || bench.provenance?.algorithm || '—'}</td>
                          <td>{rep.runs ?? bench.runs ?? '—'}</td>
                          <td>
                            {synVal != null
                              ? `${isReg ? 'R²' : 'F1'} ${Number(synVal).toFixed(4)}`
                              : '—'}
                          </td>
                          <td style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <button
                              type="button"
                              className={`compare-toggle-btn ${isSelected ? 'selected' : ''}`}
                              onClick={() => toggleCompareReport(rep._id)}
                            >
                              {isSelected ? 'Compared' : 'Compare'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReport(rep._id)}
                              aria-label={`Delete report ${rep.targetColumn}`}
                              style={{ color: '#f43f5e', background: 'none', border: 'none', padding: 0 }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {recentJobs.length > 0 && (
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
